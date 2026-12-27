import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatScreen } from "./ChatScreen";

const answer = (title?: string) =>
  Response.json({ type: "rulesAnswer", text: "It moves in an L.", sources: [], title });
const serverError = () => Response.json({ error: { code: "serverError" } }, { status: 500 });

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => answer("How knights move"));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });
const sentRequest = (call = 0) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

/** Holds the reply back until the test calls the function that this gives. */
function holdReply(): (response: Response) => void {
  let release: (response: Response) => void = () => {};
  fetchMock.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));
  return (response) => release(response);
}

describe("sending a message", () => {
  it("sends once on Enter, then shows the question and answer and clears the box", async () => {
    const release = holdReply();
    render(<ChatScreen />);
    await userEvent.type(box(), "How do knights move?{Enter}{Enter}");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentRequest()).toMatchObject({ message: "How do knights move?", needsTitle: true });
    expect(button("Ask Chessmate").disabled).toBe(true);
    expect(button("Start new chat").disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("Working on your answer…");

    release(answer("How knights move"));
    expect(await screen.findByText("It moves in an L.")).toBeTruthy();
    expect(within(screen.getByRole("main")).getByText(/How do knights move/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("How knights move");
    expect(box().value).toBe("");
    expect(document.activeElement).toBe(box());
    expect(screen.getByText("4 of 20,000 words used")).toBeTruthy();
  });

  it("adds a line on Shift+Enter", async () => {
    render(<ChatScreen />);
    await userEvent.type(box(), "One{Shift>}{Enter}{/Shift}Two");
    expect(box().value).toBe("One\nTwo");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks for a question when the box is empty", async () => {
    render(<ChatScreen />);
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
    render(<ChatScreen />);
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
    render(<ChatScreen />);
    await userEvent.type(box(), "Why?");
    await userEvent.click(button("Ask Chessmate"));
    expect((await screen.findByRole("alert")).textContent).toContain("Something went wrong");
    expect(box().value).toBe("Why?");
    expect(document.activeElement).toBe(box());
    expect(screen.getByText("0 of 20,000 words used")).toBeTruthy();

    await userEvent.click(button("Try again"));
    expect(await screen.findByText("It moves in an L.")).toBeTruthy();
  });

  it("asks for a title only until the chat has one", async () => {
    fetchMock.mockImplementationOnce(async () => answer());
    render(<ChatScreen />);
    for (const question of ["One", "Two", "Three"]) {
      await userEvent.type(box(), `${question}{Enter}`);
      await waitFor(() => expect(box().value).toBe(""));
    }
    expect([0, 1, 2].map((call) => sentRequest(call).needsTitle)).toEqual([true, true, false]);
  });
});

describe("the Start screen", () => {
  it("fills the box from an example without sending it", async () => {
    render(<ChatScreen />);
    await userEvent.click(button("Ask how castling works"));
    expect(box().value).toBe("How does castling work?");
    expect(document.activeElement).toBe(box());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks before it replaces typed text", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    render(<ChatScreen />);
    await userEvent.type(box(), "My question");
    await userEvent.click(button("Ask when a game is a draw"));
    expect(box().value).toBe("My question");
    await userEvent.click(button("Ask when a game is a draw"));
    expect(box().value).toBe("When is a game a draw?");
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it("says that it is looking for the best move", async () => {
    holdReply();
    render(<ChatScreen />);
    await userEvent.click(button("Find my best move"));
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("status").textContent).toContain("Looking for your best move…");
  });
});

describe("changing chats", () => {
  async function startSecondChat() {
    render(<ChatScreen />);
    await userEvent.type(box(), "One{Enter}");
    await screen.findByText("It moves in an L.");
    await userEvent.click(screen.getAllByRole("button", { name: "Start new chat" })[0]!);
  }

  it("shows the Start screen with the past chat listed and focus in the box", async () => {
    await startSecondChat();
    expect(screen.getByRole("heading", { name: /Clear rules/ })).toBeTruthy();
    expect(button(/How knights move.*Read only · Today/)).toBeTruthy();
    expect(document.activeElement).toBe(box());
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
