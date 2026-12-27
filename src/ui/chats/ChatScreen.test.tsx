import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CASTLING_BOARD } from "@/shared/exampleBoards";
import { ChatScreen } from "./ChatScreen";

const answer = (title?: string) =>
  Response.json({ type: "rulesAnswer", text: "It moves in an L.", sources: [], title });
const serverError = () => Response.json({ error: { code: "serverError" } }, { status: 500 });

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => answer("How knights move"));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("indexedDB", new IDBFactory());
  // jsdom cannot scroll, or open dialogs as modal.
  Element.prototype.scrollIntoView = () => {};
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Leaves out the hidden copy of the answer that screen readers announce. */
const inChat = () => within(screen.getByRole("main"));
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });
const sentRequest = (call = 0) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

/** Holds the reply back until the test calls the function that this gives. */
function holdReply(): (response: Response) => void {
  let release: (response: Response) => void = () => {};
  fetchMock.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));
  return (response) => release(response);
}

/** Waits until the saved chats have loaded. */
async function openApp() {
  render(<ChatScreen />);
  await screen.findByRole("main");
}

async function askAndWait(question: string) {
  await userEvent.type(box(), `${question}{Enter}`);
  await waitFor(() => expect(box().value).toBe(""));
}

const privacyLink = () =>
  screen.getByRole<HTMLAnchorElement>("link", { name: /^Read the privacy notice/ });

/** Closes the page and opens it again. */
async function reopenApp() {
  cleanup();
  await openApp();
}

async function startNewChat() {
  await userEvent.click(screen.getAllByRole("button", { name: "Start new chat" })[0]!);
  await userEvent.click(within(screen.getByRole("dialog")).getByText("Start new chat"));
}

describe("sending a message", () => {
  it("sends once on Enter, then shows the question and answer and clears the box", async () => {
    const release = holdReply();
    await openApp();
    await userEvent.type(box(), "How do knights move?{Enter}{Enter}");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentRequest()).toMatchObject({ message: "How do knights move?", needsTitle: true });
    expect(button("Ask Chessmate").disabled).toBe(true);
    expect(privacyLink().target).toBe("_blank"); // Leaving the page would lose the reply.
    expect(button("Start new chat").disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("Working on your answer…");

    release(answer("How knights move"));
    expect(await inChat().findByText("It moves in an L.")).toBeTruthy();
    expect(within(screen.getByRole("main")).getByText(/How do knights move/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("How knights move");
    expect(box().value).toBe("");
    expect(document.activeElement).toBe(box());
    expect(screen.getByText("4 of 20,000 words used")).toBeTruthy();
  });

  it("adds a line on Shift+Enter", async () => {
    await openApp();
    await userEvent.type(box(), "One{Shift>}{Enter}{/Shift}Two");
    expect(box().value).toBe("One\nTwo");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks for a question when the box is empty", async () => {
    await openApp();
    expect(screen.getByText("Type a question to send it")).toBeTruthy();
    await userEvent.type(box(), "  {Enter}");
    expect(screen.getByRole("alert").textContent).toContain("Enter a chess question");
    expect(button("Ask Chessmate").disabled).toBe(true);
    expect(document.activeElement).toBe(box());
    await userEvent.type(box(), "H");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not send a message over 1,000 words", async () => {
    await openApp();
    await userEvent.click(box());
    await userEvent.paste("why ".repeat(1_120));
    expect(screen.getByRole("alert").textContent).toContain(
      "It has 1,120 words. Shorten it to 1,000 or fewer.",
    );
    await userEvent.keyboard("{Enter}");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the draft and the word count after an error, and can try again", async () => {
    fetchMock.mockImplementationOnce(async () => serverError());
    await openApp();
    await userEvent.type(box(), "Why?");
    await userEvent.click(button("Ask Chessmate"));
    expect((await screen.findByRole("alert")).textContent).toContain("Something went wrong");
    expect(box().value).toBe("Why?");
    expect(document.activeElement).toBe(box());
    expect(screen.getByText("0 of 20,000 words used")).toBeTruthy();

    await userEvent.click(button("Try again"));
    expect(await inChat().findByText("It moves in an L.")).toBeTruthy();
  });

  it("asks for a title only until the chat has one", async () => {
    fetchMock.mockImplementationOnce(async () =>
      Response.json({ type: "missingDetails", text: "Which colour?" }),
    );
    await openApp();
    await askAndWait("One");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("New chat");
    await askAndWait("Two");
    await askAndWait("Three");
    expect([0, 1, 2].map((call) => sentRequest(call).needsTitle)).toEqual([true, true, false]);
  });
});

describe("what is sent with a question", () => {
  it("sends the last four messages of this chat, and none from past chats", async () => {
    await openApp();
    await askAndWait("Old");
    await startNewChat();
    for (const question of ["One", "Two", "Three"]) await askAndWait(question);
    expect(sentRequest(1).context).toEqual([]);
    expect(sentRequest(3).context.map(({ text }: { text: string }) => text)).toEqual([
      "One",
      "It moves in an L.",
      "Two",
      "It moves in an L.",
    ]);
  });

  it("leaves out older messages that do not fit in 500 words", async () => {
    await openApp();
    await userEvent.click(box());
    await userEvent.paste("why ".repeat(499));
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(box().value).toBe(""));
    await askAndWait("Two");
    expect(sentRequest(1).context).toEqual([{ author: "coach", text: "It moves in an L." }]);
  });
});

describe("answers", () => {
  const reply = (body: object) => fetchMock.mockImplementation(async () => Response.json(body));

  it("shows labels, lists and notation, and links the Article", async () => {
    reply({
      type: "rulesAnswer",
      text: "Hi.\n\n**You can if:**\n- One\n- Two `0-0`",
      article: { number: "3.8.2", inForceFrom: "2023-01-01" },
      sources: [],
    });
    await openApp();
    await askAndWait("Why?");
    expect(inChat().getByText("You can if:").tagName).toBe("STRONG");
    expect(inChat().getAllByRole("listitem")).toHaveLength(2);
    expect(inChat().getByText("0-0").className).toBe("notation");
    const link = inChat().getByRole("link", { name: /Article 3\.8\.2.*1 January 2023/ });
    expect(link.getAttribute("href")).toContain("handbook.fide.com");
  });

  it("shows only the text when the board is not real chess", async () => {
    const board = { ...CASTLING_BOARD, moves: ["e1e5"] };
    reply({ type: "rulesAnswer", text: "Like this.", sources: [], board });
    await openApp();
    await askAndWait("Why?");
    expect(inChat().getByText("Like this.").closest(".answer-without-board")).toBeTruthy();
    expect(inChat().queryByRole("img")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says when no rule was found, and announces the answer once", async () => {
    reply({ type: "ruleNotFound", text: "I **don’t** want to guess." });
    await openApp();
    await askAndWait("Why?");
    expect(inChat().getByText("We couldn’t find that rule")).toBeTruthy();
    expect(document.querySelector("[aria-live]")?.textContent).toBe(
      "We couldn’t find that rule. I don’t want to guess.",
    );
    await userEvent.click(button("Why?"));
    expect(document.querySelector("[aria-live]")?.textContent).toBe("");
  });

  it("uses the opening words when there is no title", async () => {
    reply({ type: "otherTopic", text: "I only know chess." });
    await openApp();
    await askAndWait("Please tell me how I should cook rice for six people");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Please tell me how I should cook rice…",
    );
  });
});

describe("saved chats", () => {
  it("reopens the current chat with its unsent message, and can continue it", async () => {
    await openApp();
    await askAndWait("One");
    await userEvent.type(box(), "Unsent");
    await reopenApp();
    expect(inChat().getByText("One")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("How knights move");
    expect(box().value).toBe("Unsent");
    expect(screen.queryByRole("alert")).toBeNull();

    await userEvent.clear(box());
    await askAndWait("Two");
    await reopenApp();
    expect(inChat().getAllByText("It moves in an L.")).toHaveLength(2);
    expect(box().value).toBe("");
  });

  it("keeps a past chat read-only", async () => {
    await openApp();
    await askAndWait("One");
    await startNewChat();
    await reopenApp();
    expect(screen.getByRole("heading", { name: /Clear rules/ })).toBeTruthy();
    await userEvent.click(button(/How knights move/));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("marks a question as not answered when the page closed too early", async () => {
    holdReply();
    await openApp();
    await userEvent.type(box(), "One{Enter}");
    await reopenApp();
    expect(screen.getByRole("alert").textContent).toContain("Your question wasn’t answered");
    expect(box().value).toBe("One");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await userEvent.click(button("Try again"));
    expect(await inChat().findByText("It moves in an L.")).toBeTruthy();
  });

  it("does not blame a refresh when the server had already refused", async () => {
    fetchMock.mockImplementationOnce(async () => serverError());
    await openApp();
    await userEvent.type(box(), "One{Enter}");
    await screen.findByRole("alert");
    await reopenApp();
    expect(box().value).toBe("One");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the messages of two tabs that use the same chat", async () => {
    await openApp();
    await askAndWait("One");
    const first = within(document.body.lastElementChild as HTMLElement);
    const second = within(render(<ChatScreen />).container);
    await second.findByText("One");
    await userEvent.type(first.getByRole("textbox"), "From the first tab{Enter}");
    await first.findByText("From the first tab", { selector: ".user-message" });
    await userEvent.type(second.getByRole("textbox"), "From the second tab{Enter}");
    await second.findByText("From the second tab", { selector: ".user-message" });
    await reopenApp();
    expect(inChat().getByText("From the first tab")).toBeTruthy();
    expect(inChat().getByText("From the second tab")).toBeTruthy();
  });

  it("warns when nothing can be saved, and the user can keep chatting", async () => {
    vi.stubGlobal("indexedDB", {
      open: () => {
        throw new Error("No storage");
      },
    });
    await openApp();
    expect(screen.getByText("This chat won’t be saved")).toBeTruthy();
    expect(privacyLink().target).toBe("_blank"); // Leaving the page would lose the chat.
    await askAndWait("One");
    await askAndWait("Two");
    expect(inChat().getAllByText("It moves in an L.")).toHaveLength(2);
  });

  it("warns when storage fills up, and keeps earlier chats", async () => {
    await openApp();
    await askAndWait("One");
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await askAndWait("Two");
    expect(screen.getByText("This chat won’t be saved")).toBeTruthy();
    expect(inChat().getByText("Two")).toBeTruthy();
    put.mockRestore();
    await reopenApp();
    expect(inChat().getByText("One")).toBeTruthy();
  });
});

describe("voice input", () => {
  it("stops when a new chat starts, and keeps the words", async () => {
    const abort = vi.fn();
    vi.stubGlobal(
      "webkitSpeechRecognition",
      class {
        start() {}
        abort = abort;
      },
    );
    await openApp();
    await askAndWait("One");
    expect(privacyLink().target).toBe("");
    await userEvent.type(box(), "My words");
    await userEvent.click(button("Speak your question"));
    expect(abort).not.toHaveBeenCalled();
    await startNewChat();
    expect(abort).toHaveBeenCalled();
    expect(button("Speak your question")).toBeTruthy();
    expect(box().value).toBe("My words");
    expect(document.activeElement).toBe(box());
  });
});

describe("the Start screen", () => {
  it("fills the box from an example without sending it", async () => {
    await openApp();
    await userEvent.click(button("Ask how castling works"));
    expect(box().value).toBe("How does castling work?");
    expect(document.activeElement).toBe(box());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks before it replaces typed text", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    await openApp();
    await userEvent.type(box(), "My question");
    await userEvent.click(button("Ask when a game is a draw"));
    expect(box().value).toBe("My question");
    await userEvent.click(button("Ask when a game is a draw"));
    expect(box().value).toBe("When is a game a draw?");
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it("says that it is looking for the best move", async () => {
    holdReply();
    await openApp();
    await userEvent.click(button("Find my best move"));
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("status").textContent).toContain("Looking for your best move…");
  });
});

describe("changing chats", () => {
  async function startSecondChat() {
    await openApp();
    await askAndWait("One");
    await startNewChat();
  }

  it("shows the Start screen with the past chat listed and focus in the box", async () => {
    await startSecondChat();
    expect(screen.getByRole("heading", { name: /Clear rules/ })).toBeTruthy();
    expect(button(/How knights move.*Read only · Today/)).toBeTruthy();
    expect(document.activeElement).toBe(box());
  });

  it("asks before it closes the current chat", async () => {
    await openApp();
    await askAndWait("One");
    await userEvent.click(screen.getAllByRole("button", { name: "Start new chat" })[0]!);
    await userEvent.click(button("Keep current chat"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(inChat().getByText("One")).toBeTruthy();
    expect(box()).toBeTruthy();
  });

  it("opens a past chat without a message box, and keeps the draft", async () => {
    await startSecondChat();
    await userEvent.type(box(), "My draft");
    await userEvent.click(button(/How knights move/));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("This chat is read only")).toBeTruthy();
    await userEvent.click(within(screen.getByRole("complementary")).getByText("Start new chat"));
    expect(box().value).toBe("My draft");

    await userEvent.click(button(/How knights move/));
    await userEvent.click(
      within(screen.getByRole("main").parentElement!).getByText("Start new chat"),
    );
    expect(document.activeElement).toBe(box());
  });

  it("saves a reply to the chat that asked, even while a past chat is open", async () => {
    await startSecondChat();
    const release = holdReply();
    await userEvent.type(box(), "Two{Enter}");
    await userEvent.click(button(/How knights move/));
    const newChatButtons = screen.getAllByRole<HTMLButtonElement>("button", {
      name: "Start new chat",
    });
    expect(newChatButtons.map(({ disabled }) => disabled)).toEqual(newChatButtons.map(() => true));
    release(answer("Second chat"));
    expect(await screen.findByRole("button", { name: "Second chat" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("How knights move");
    await userEvent.click(button("Second chat"));
    expect(within(screen.getByRole("main")).getByText("Two")).toBeTruthy();
  });
});
