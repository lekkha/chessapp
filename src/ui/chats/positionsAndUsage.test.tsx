import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChessEngine } from "@/chess/engine";
import { BEST_MOVE_BOARD, CASTLING_BOARD } from "@/shared/exampleBoards";
import { ChatScreen } from "./ChatScreen";
import { openChatStorage } from "./chatStorage";

const positionReply = {
  type: "positionToConfirm",
  text: "Is this right?",
  position: BEST_MOVE_BOARD.position,
  isCastlingKnown: false,
  isEnPassantKnown: false,
};
const bestMove = { type: "bestMove", text: "The king is trapped.", move: "e1e8", title: "Mate" };
const IN_WORDS =
  "What’s my best move? White: king g1, rook e1, pawns f2, g2, h2. Black: king g8, rook b2, pawns f7, g7, h7. It’s White’s turn.";

const fetchMock = vi.fn<typeof fetch>();
const chooseMove = vi.fn<ChessEngine["chooseMove"]>();
beforeEach(() => {
  chooseMove.mockReset().mockResolvedValue("e1e8");
  fetchMock
    .mockReset()
    .mockImplementation(async (_url, options) =>
      Response.json(
        JSON.parse(String(options?.body)).type === "explainMove" ? bestMove : positionReply,
      ),
    );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("indexedDB", new IDBFactory());
  Element.prototype.scrollIntoView = () => {}; // jsdom cannot scroll.
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const inChat = () => within(screen.getByRole("main"));
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const sentRequest = (call: number) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

async function openApp() {
  render(<ChatScreen engine={{ chooseMove }} />);
  await screen.findByRole("textbox");
}
async function ask(question: string) {
  await userEvent.type(box(), `${question}{Enter}`);
  await waitFor(() => expect(box().readOnly).toBe(false));
}

describe("the position check", () => {
  it("shows the pieces in words and on the board, without a move", async () => {
    await openApp();
    await ask("Best move?");
    expect(inChat().getByRole("heading", { name: "Is this your position?" })).toBeTruthy();
    expect(inChat().getByText(/king g8, rook b2, pawns f7, g7, h7/)).toBeTruthy();
    expect(inChat().getByRole("img", { name: /White king on g1.*White to move\./ })).toBeTruthy();
    expect(box().placeholder).toBe("Or type a correction");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("New chat");
    expect(chooseMove).not.toHaveBeenCalled();
  });

  it("is confirmed once with the button, and focus moves to the confirmed row", async () => {
    let giveMove: (move: string) => void = () => {};
    chooseMove.mockReturnValue(new Promise((resolve) => (giveMove = resolve)));
    await openApp();
    await ask("Best move?");
    await userEvent.dblClick(button("Find my best move"));
    expect(screen.getByRole("status").textContent).toContain("Looking for your best move…");
    const row = inChat().getByText("Position confirmed").parentElement;
    expect(document.activeElement).toBe(row);

    giveMove("e1e8");
    expect(await inChat().findByText("The king is trapped.")).toBeTruthy();
    expect(chooseMove).toHaveBeenCalledTimes(1);
    expect(chooseMove.mock.calls[0]?.[0]).toBe("6k1/5ppp/8/8/8/8/1r3PPP/4R1K1 w - - 0 1");
    expect(sentRequest(1)).toMatchObject({ type: "explainMove", move: "e1e8", needsTitle: true });
    expect(screen.queryByRole("button", { name: "Find my best move" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Mate");
    expect(screen.getByText("2 of 20,000 words used")).toBeTruthy();

    cleanup();
    await openApp();
    expect(inChat().getByText("Position confirmed")).toBeTruthy();
  });

  it("is confirmed by typing yes", async () => {
    await openApp();
    await ask("Best move?");
    await ask("Yes!");
    expect(inChat().getByText("The king is trapped.")).toBeTruthy();
    expect(inChat().getByText("Yes!")).toBeTruthy();
    expect(box().value).toBe("");
    expect(screen.getByText("3 of 20,000 words used")).toBeTruthy();
  });

  it("puts the position in the box to change it, and asks before it replaces text", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await openApp();
    await ask("Best move?");
    await userEvent.type(box(), "Hm");
    await userEvent.click(button("Change the position"));
    expect(box().value).toBe("Hm");
    expect(confirm).toHaveBeenCalledTimes(1);
    await userEvent.clear(box());
    await userEvent.click(button("Change the position"));
    expect(box().value).toBe(IN_WORDS);
    expect(document.activeElement).toBe(box());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends the position with a correction, and only the new card has buttons", async () => {
    await openApp();
    await ask("Best move?");
    await ask("The rook is on e1");
    expect(sentRequest(1).context[1].text).toContain("White: king g1, rook e1");
    expect(inChat().getAllByText("Is this your position?")).toHaveLength(2);
    const cards = inChat().getAllByRole("article");
    expect(within(cards[0]!).queryByRole("button")).toBeNull();
    expect(within(cards[1]!).getAllByRole("button")).toHaveLength(2);
  });

  it("still sends the position with a correction after other questions", async () => {
    await openApp();
    await ask("Best move?");
    fetchMock.mockImplementation(async () =>
      Response.json({ type: "rulesAnswer", text: "It moves in an L.", sources: [] }),
    );
    for (const question of ["One", "Two", "Three"]) await ask(question);
    expect(box().placeholder).toBe("Or type a correction");
    await ask("The rook is on d1");
    const { context } = sentRequest(4);
    expect(context).toHaveLength(4);
    expect(context[0].text).toContain("White: king g1, rook e1");
  });

  it("keeps the position when the best move fails, and can try again", async () => {
    chooseMove.mockRejectedValueOnce(new Error("engine"));
    await openApp();
    await ask("Best move?");
    await userEvent.click(button("Find my best move"));
    const alert = await inChat().findByRole("alert");
    expect(alert.textContent).toContain("Best-move advice isn’t available right now");
    expect(document.activeElement).toBe(button("Try again"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await userEvent.click(button("Try again"));
    expect(await inChat().findByText("The king is trapped.")).toBeTruthy();
  });

  it("shows the engine's move in words, on the board and to screen readers", async () => {
    await openApp();
    await ask("Best move?");
    await userEvent.click(button("Find my best move"));
    expect(
      (await inChat().findByRole("heading", { name: "Move your rook to e8 (Re8#)" })).tagName,
    ).toBe("H2");
    expect(inChat().getByText("This is checkmate, so you win the game.")).toBeTruthy();
    expect(inChat().getByText(/sign means checkmate/)).toBeTruthy();
    expect(inChat().getByText(/A chess engine chose this move/)).toBeTruthy();
    const board = inChat().getByRole("img", { name: /An arrow shows/ });
    expect(board.querySelectorAll("[data-arrow]")).toHaveLength(1);
    expect(board.querySelector("[data-arrow]")?.getAttribute("data-arrow")).toBe("e1e8");
    expect(document.querySelector("[aria-live]")?.textContent).toBe(
      "Best move: Move your rook to e8. This is checkmate, so you win the game. Why it works: The king is trapped.",
    );

    await ask("Why?");
    expect(sentRequest(2).context.at(-1).text).toContain("Move your rook to e8 (Re8#)");
  });

  it("leaves out the checkmate parts for another move, and draws the engine's own move", async () => {
    chooseMove.mockResolvedValue("e1e2");
    await openApp();
    await ask("Best move?");
    await userEvent.click(button("Find my best move"));
    expect(
      await inChat().findByRole("heading", { name: "Move your rook to e2 (Re2)" }),
    ).toBeTruthy();
    expect(inChat().queryByText(/checkmate/i)).toBeNull();
    expect(document.querySelector('[data-arrow="e1e2"]')).toBeTruthy();
  });

  it("shows no move when the engine gives an illegal one", async () => {
    chooseMove.mockResolvedValue("e1f2");
    await openApp();
    await ask("Best move?");
    await userEvent.click(button("Find my best move"));
    expect((await inChat().findByRole("alert")).textContent).toContain("Best-move advice isn’t");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("asks for a detail that matters, and sends what is known with the answer", async () => {
    const reply = {
      ...positionReply,
      position: { ...CASTLING_BOARD.position, castlingRights: [] },
    };
    fetchMock.mockImplementationOnce(async () => Response.json(reply));
    await openApp();
    await ask("Best move?");
    expect(inChat().getByText(/Who can still castle\?/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Find my best move" })).toBeNull();
    await ask("yes");
    expect(chooseMove).not.toHaveBeenCalled();
    expect(sentRequest(1).context[1].text).toContain("White: king e1, rook h1");
  });

  it("explains an impossible position, and offers no move", async () => {
    const { position } = BEST_MOVE_BOARD;
    const pieces = [...position.pieces, { colour: "white", type: "king", square: "a1" }];
    const reply = { ...positionReply, position: { ...position, pieces } };
    fetchMock.mockImplementationOnce(async () => Response.json(reply));
    await openApp();
    await ask("Best move?");
    expect(inChat().getByText("This position can’t happen in a real game")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Find my best move" })).toBeNull();
  });

  it("shows the server error when the position data is broken", async () => {
    const reply = { ...positionReply, position: { pieces: [] } };
    fetchMock.mockImplementationOnce(async () => Response.json(reply));
    await openApp();
    await ask("Best move?");
    expect(screen.getByRole("alert").textContent).toContain("Something went wrong on our side");
    expect(box().value).toBe("Best move?");
  });
});

describe("web sources", () => {
  it("shows links, dates and warnings, and never links an unsafe address", async () => {
    const source = (url: string, publishedOn: string | null, mayBeOutOfDate: boolean) => ({
      title: `Page ${url}`,
      url,
      publishedOn,
      mayBeOutOfDate,
    });
    fetchMock.mockImplementationOnce(async () =>
      Response.json({
        type: "rulesAnswer",
        text: "A custom.",
        sources: [
          source("https://www.example.org/new", "2024-05-14", false),
          source("https://example.org/old", "2019-03-12", true),
          source("javascript:alert(1)", null, true),
        ],
      }),
    );
    await openApp();
    await ask("Why?");
    const [current, old, unsafe] = inChat().getAllByRole("listitem");
    expect(current!.textContent).toContain("Published 14 May 2024");
    expect(current!.textContent).not.toContain("Warning");
    expect(within(current!).getByRole("link").getAttribute("target")).toBe("_blank");
    expect(within(current!).getByRole("link").textContent).toContain("example.org/new");
    expect(old!.textContent).toContain("Published 12 March 2019");
    expect(old!.textContent).toContain(
      "WarningThis source may be out of date. The rules may have changed.",
    );
    expect(unsafe!.textContent).toContain("javascript:alert(1)");
    expect(unsafe!.textContent).toContain("No date given");
    expect(within(unsafe!).queryByRole("link")).toBeNull();
  });
});

describe("the word limit", () => {
  /** Uses up words in the browser's storage, as another tab would. */
  async function useWords(count: number) {
    const storage = await openChatStorage();
    const chat = { id: "other", lastUsedAt: new Date(), isReadOnly: true, messages: [] };
    await storage.saveExchange(chat, {
      question: "word ".repeat(count),
      reply: { type: "otherTopic", text: "Hi" },
      sentAt: new Date(),
      isConfirmation: false,
    });
  }

  it("answers the last message, then stops new ones, also after a refresh", async () => {
    await useWords(19_999);
    await openApp();
    expect(screen.getByText("19,999 of 20,000 words used")).toBeTruthy();
    await userEvent.type(box(), "Best move?{Enter}");
    expect(await inChat().findByText("Is this your position?")).toBeTruthy();

    cleanup();
    render(<ChatScreen engine={{ chooseMove }} />);
    expect(await screen.findByText("You’ve reached your 20,000-word limit")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();

    await userEvent.click(button("Find my best move"));
    expect(await inChat().findByText("The king is trapped.")).toBeTruthy();
  });

  it("uses the words from another tab before it sends", async () => {
    await openApp();
    await useWords(20_000);
    await userEvent.type(box(), "One{Enter}");
    expect(await screen.findByText("You’ve reached your 20,000-word limit")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses no words when a request fails", async () => {
    await useWords(19_999);
    await openApp();
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await ask("One two");
    expect(screen.getByText("19,999 of 20,000 words used")).toBeTruthy();
    await userEvent.click(button("Try again"));
    expect(await inChat().findByText("Is this your position?")).toBeTruthy();
  });
});
