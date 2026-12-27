import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChessEngine } from "@/chess/engine";
import { BEST_MOVE_BOARD } from "@/shared/exampleBoards";
import { formatDateAndTime, formatTime } from "@/shared/formatDate";
import { ChatScreen } from "./ChatScreen";
import { openChatStorage } from "./chatStorage";

const DAY_MS = 24 * 60 * 60 * 1000;
const rulesAnswer = {
  type: "rulesAnswer",
  text: "It moves in an L.",
  sources: [],
  title: "Knights",
};
const positionReply = {
  type: "positionToConfirm",
  text: "Is this right?",
  position: BEST_MOVE_BOARD.position,
  isCastlingKnown: true,
  isEnPassantKnown: true,
};
const bestMove = { type: "bestMove", text: "The king is trapped.", move: "e1e8", title: "Mate" };

const fetchMock = vi.fn<typeof fetch>();
const chooseMove = vi.fn<ChessEngine["chooseMove"]>();
let messageReply: object;
beforeEach(() => {
  messageReply = rulesAnswer;
  chooseMove.mockReset().mockResolvedValue("e1e8");
  fetchMock.mockReset().mockImplementation(async (_url, options) => {
    const { type } = JSON.parse(String(options?.body));
    return Response.json(type === "explainMove" ? bestMove : messageReply);
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("indexedDB", new IDBFactory());
  Element.prototype.scrollIntoView = () => {}; // jsdom cannot scroll.
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const inChat = () => within(screen.getByRole("main"));
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your chess question" });
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const findPauseNotice = () => screen.findByText("You’ve reached your 20,000-word limit");
const loadPauseEnd = async () => (await (await openChatStorage()).loadUsage()).pauseEndsAt!;

/** Uses words in the browser's storage, as another tab would. */
async function spendWords(count: number, sentAt = new Date()) {
  const storage = await openChatStorage();
  const chat = {
    id: "past",
    title: "Past chat",
    lastUsedAt: sentAt,
    isReadOnly: true,
    messages: [],
  };
  await storage.saveExchange(chat, {
    question: "word ".repeat(count),
    reply: { type: "otherTopic", text: "Hi" },
    sentAt,
    isConfirmation: false,
  });
}
async function openApp() {
  render(<ChatScreen engine={{ chooseMove }} />);
  await screen.findByRole("main");
}
/** Sends the message that reaches the limit. */
async function reachLimit() {
  await spendWords(19_999);
  await openApp();
  await userEvent.type(box(), "Why?{Enter}");
  await findPauseNotice();
}

describe("the pause", () => {
  it("replaces the box after the answer, takes its focus and is announced", async () => {
    await reachLimit();
    expect(inChat().getByText("It moves in an L.")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    const pauseEnd = await loadPauseEnd();
    const resumes = `You can send messages again on ${formatDateAndTime(pauseEnd)}.`;
    expect(document.activeElement?.textContent).toContain(resumes);
    expect(document.querySelector("[aria-live]")?.textContent).toContain(resumes);
    const sentAt = new Date(pauseEnd.getTime() - DAY_MS);
    expect(inChat().getByText(formatTime(sentAt)).className).toContain("sent-at");
  });

  it("disables new chats, and past chats say when sending resumes", async () => {
    await reachLimit();
    const resumesAt = formatDateAndTime(await loadPauseEnd());
    expect(button("Start new chat").disabled).toBe(true);
    expect(screen.getByText(`Available ${resumesAt}`)).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /Past chat/ }));
    expect(screen.getByText("This chat is read only")).toBeTruthy();
    expect(screen.getByText(`You can send messages again on ${resumesAt}.`)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Start new chat" })).toHaveLength(1);
  });

  it("is still there after a refresh, without taking focus", async () => {
    await reachLimit();
    cleanup();
    await openApp();
    await findPauseNotice();
    expect(document.activeElement).toBe(document.body);
  });

  it("shows an unsent message, which returns to the box when the pause ends", async () => {
    await openApp();
    await userEvent.type(box(), "Not sent");
    await spendWords(20_000, new Date(Date.now() - DAY_MS + 1_500));
    await userEvent.keyboard("{Enter}");
    await findPauseNotice();
    expect(fetchMock).not.toHaveBeenCalled();
    const unsent = screen.getByRole<HTMLTextAreaElement>("textbox", {
      name: "Your unsent message",
    });
    expect([unsent.value, unsent.readOnly]).toEqual(["Not sent", true]);
    expect(button("Ask how castling works").disabled).toBe(true);

    await waitFor(() => expect(box().value).toBe("Not sent"), { timeout: 3_000 });
    expect(screen.getByText("0 of 20,000 words used")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ends as soon as a sleeping computer wakes up", async () => {
    await reachLimit();
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + DAY_MS });
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(box()).toBeTruthy();
    const newChatButtons = screen.getAllByRole<HTMLButtonElement>("button", {
      name: "Start new chat",
    });
    expect(newChatButtons.map(({ disabled }) => disabled)).toEqual([false, false]);
  });
});

describe("a position during the pause", () => {
  it("can be confirmed once, also after a refresh, and the pause ends at the same time", async () => {
    messageReply = positionReply;
    await reachLimit();
    const pauseEnd = await loadPauseEnd();
    cleanup();
    await openApp();
    expect(button("Change the position").disabled).toBe(true);

    let giveMove: (move: string) => void = () => {};
    chooseMove.mockReturnValueOnce(new Promise((resolve) => (giveMove = resolve)));
    await userEvent.click(button("Find my best move"));
    const status = inChat().getByRole("status");
    expect(status.textContent).toBe("Looking for your best move…");
    expect(document.activeElement).toBe(status);
    expect(screen.queryByRole("button", { name: "Find my best move" })).toBeNull();

    giveMove("e1e8");
    expect(await inChat().findByText("The king is trapped.")).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Position confirmed");
    expect(await loadPauseEnd()).toEqual(pauseEnd);
  });

  it("can be tried again after a failure", async () => {
    messageReply = positionReply;
    chooseMove.mockRejectedValueOnce(new Error("engine"));
    await reachLimit();
    await userEvent.click(button("Find my best move"));
    const alert = await inChat().findByRole("alert");
    expect(alert.textContent).toContain("I won’t guess a move for you. Try again.");
    expect(alert.textContent).not.toContain("rule");
    await userEvent.click(button("Try again"));
    expect(await inChat().findByText("The king is trapped.")).toBeTruthy();
    expect(chooseMove.mock.calls[0]?.[0]).toBe(chooseMove.mock.calls[1]?.[0]);
  });

  it("cannot be confirmed when another message reached the limit", async () => {
    messageReply = positionReply;
    await spendWords(19_997);
    await openApp();
    await userEvent.type(box(), "Best move?{Enter}");
    await inChat().findByText("Is this your position?");
    messageReply = rulesAnswer;
    await userEvent.type(box(), "Why?{Enter}");
    await findPauseNotice();
    expect(button("Find my best move").disabled).toBe(true);
    expect(button("Change the position").disabled).toBe(true);
    expect(chooseMove).not.toHaveBeenCalled();
  });
});
