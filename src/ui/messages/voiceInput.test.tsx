import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageArea } from "./MessageArea";

/** Stands in for the browser's speech recognition. */
class TestRecognition {
  static newest: TestRecognition;
  onresult?: (event: object) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn(() => this.end());
  abort = vi.fn(() => this.end("aborted"));
  constructor() {
    TestRecognition.newest = this;
  }
  hear(...parts: string[]) {
    act(() => this.onresult?.({ results: parts.map((transcript) => [{ transcript }]) }));
  }
  end(error?: string) {
    act(() => {
      if (error) this.onerror?.({ error });
      this.onend?.();
    });
  }
}

const onSend = vi.fn();
const onChangeDraft = vi.fn();
/** Its two buttons stand in for the example questions and "Find my best move". */
function TestArea({ first = "" }: { first?: string }) {
  const [draft, setDraft] = useState(first);
  const [isSending, setIsSending] = useState(false);
  return (
    <>
      <button onClick={() => setDraft("When is a game a draw?")}>Example</button>
      <button onClick={() => setIsSending(true)}>Find my best move</button>
      <MessageArea
        state={isSending ? { name: "sending", isBestMoveRequest: true } : { name: "ready" }}
        draft={draft}
        usedWordCount={0}
        onChangeDraft={(newDraft) => {
          onChangeDraft(newDraft);
          setDraft(newDraft);
        }}
        onSend={onSend}
        onStartNewChat={() => {}}
      />
    </>
  );
}

beforeEach(() => {
  onSend.mockReset();
  onChangeDraft.mockReset();
  vi.stubGlobal("webkitSpeechRecognition", TestRecognition);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const speak = () => userEvent.click(button("Speak your question"));

describe("voice input", () => {
  it("puts the words after the typed text, and sends nothing until asked", async () => {
    render(<TestArea first="Tell me: " />);
    await speak();
    expect(screen.getByRole("status").textContent).toBe(
      "Listening… Check your words here before you send them.",
    );
    expect(button("Ask Chessmate").disabled).toBe(true);
    TestRecognition.newest.hear("how does");
    TestRecognition.newest.hear("how does the ", "knight move");
    expect(box().value).toBe("Tell me: how does the knight move");
    await userEvent.type(box(), "{Enter}");
    expect(onSend).not.toHaveBeenCalled();

    await userEvent.click(button("Stop listening"));
    expect(document.activeElement).toBe(box());
    expect(screen.getByRole("status").textContent).toBe("");
    await userEvent.click(button("Ask Chessmate"));
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["not-allowed", "Microphone access is off"],
    ["no-speech", "I didn’t hear anything"],
    [undefined, "I didn’t hear anything"],
    ["network", "Voice input isn’t working right now"],
  ])("explains the problem %s and keeps the text", async (error, title) => {
    render(<TestArea first="My text" />);
    await speak();
    TestRecognition.newest.end(error);
    expect(screen.getByRole("alert").textContent).toContain(title);
    expect(box().value).toBe("My text");
    expect(button("Ask Chessmate").disabled).toBe(false);
    await userEvent.type(box(), "!");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("stops when the box goes away, and keeps the words", async () => {
    const { unmount } = render(<TestArea />);
    await speak();
    TestRecognition.newest.hear("how does");
    unmount();
    expect(TestRecognition.newest.abort).toHaveBeenCalled();
    expect(onChangeDraft).toHaveBeenLastCalledWith("how does");
  });

  it("stops when something else fills the box", async () => {
    render(<TestArea />);
    await speak();
    await userEvent.click(button("Example"));
    expect(TestRecognition.newest.abort).toHaveBeenCalled();
    expect(box().value).toBe("When is a game a draw?");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("stops when the app starts to look for a best move, and keeps the words", async () => {
    render(<TestArea />);
    await speak();
    TestRecognition.newest.hear("how does");
    await userEvent.click(button("Find my best move"));
    expect(TestRecognition.newest.abort).toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toBe("Looking for your best move…");
    expect(box().value).toBe("how does");
  });

  it("has no button in a browser without speech recognition", () => {
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    render(<TestArea />);
    expect(screen.queryByRole("button", { name: "Speak your question" })).toBeNull();
    expect(box()).toBeTruthy();
  });
});
