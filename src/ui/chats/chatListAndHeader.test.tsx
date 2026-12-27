import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatHeader } from "./ChatHeader";
import { ChatList } from "./ChatList";
import { SAMPLE_CURRENT_CHAT, SAMPLE_NOW, SAMPLE_PAST_CHATS } from "./sampleChats";

afterEach(cleanup);

const listProps = { now: SAMPLE_NOW, onStartNewChat: () => {}, onOpenChat: () => {} };

describe("ChatList", () => {
  it("shows the current chat and read-only past chats", () => {
    render(
      <ChatList
        {...listProps}
        currentChat={SAMPLE_CURRENT_CHAT}
        pastChats={SAMPLE_PAST_CHATS}
        openChatId="castling"
      />,
    );
    const current = screen.getByRole("button", { name: "How castling works" });
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: /stalemate.*Read only · Yesterday/ })).toBeTruthy();
    expect(screen.getByText(/saves your chats only in this browser/)).toBeTruthy();
  });

  it("is short on a first visit", () => {
    render(<ChatList {...listProps} pastChats={[]} />);
    expect(screen.getByText("Your past chats will appear here.")).toBeTruthy();
    expect(screen.queryByText("Current chat")).toBeNull();
    expect(screen.queryByText(/saves your chats/)).toBeNull();
    expect(screen.queryByRole("link", { name: /privacy/ })).toBeNull();
  });

  it("disables the new chat button and gives the reason", async () => {
    const onStartNewChat = vi.fn();
    render(
      <ChatList
        {...listProps}
        pastChats={[]}
        newChatDisabledReason="Available tomorrow"
        onStartNewChat={onStartNewChat}
      />,
    );
    const button = screen.getByRole("button", { name: "Start new chat" });
    await userEvent.click(button);
    expect(onStartNewChat).not.toHaveBeenCalled();
    const reasonId = button.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(reasonId)?.textContent).toBe("Available tomorrow");
  });
});

describe("ChatHeader", () => {
  it.each([
    ["a chat", "How castling works", true, true],
    ["a pause", "How castling works", false, false],
    ["the Start screen", undefined, true, false],
  ])("during %s", (_name, title, canStartNewChat, isButtonShown) => {
    render(
      <ChatHeader title={title} canStartNewChat={canStartNewChat} onStartNewChat={() => {}} />,
    );
    expect(screen.queryByRole("button", { name: "Start new chat" }) !== null).toBe(isButtonShown);
  });
});
