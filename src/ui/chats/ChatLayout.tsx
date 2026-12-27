"use client";

import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { belowBreakpoint, BREAKPOINTS } from "@/shared/breakpoints";
import { ChatHeader } from "./ChatHeader";
import { ChatList, type ChatListProps } from "./ChatList";
import { useVisibleHeight } from "./useVisibleHeight";

interface ChatLayoutProps extends ChatListProps {
  /** Missing on the Start screen. */
  openChatTitle?: string;
  /** Shown above the conversation. */
  notice?: ReactNode;
  messageArea: ReactNode;
  children: ReactNode;
}

type FocusTarget = "closeButton" | "menuButton" | "conversation";

export function ChatLayout({
  openChatTitle,
  notice,
  messageArea,
  children,
  ...chatListProps
}: ChatLayoutProps) {
  const drawerId = useId();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const conversationRef = useRef<HTMLElement>(null);
  const nextFocusRef = useRef<FocusTarget>(null);
  useVisibleHeight();

  // Runs after every render, because the target can take focus only once the drawer has changed.
  useEffect(() => {
    const target = nextFocusRef.current;
    nextFocusRef.current = null;
    if (target === "closeButton") closeButtonRef.current?.focus();
    if (target === "menuButton") menuButtonRef.current?.focus();
    if (target === "conversation") conversationRef.current?.focus();
  });

  const setDrawer = useCallback((isOpen: boolean, nextFocus: FocusTarget | null) => {
    nextFocusRef.current = nextFocus;
    setIsDrawerOpen(isOpen);
  }, []);
  const closeDrawer = () => setDrawer(false, "menuButton");

  useEffect(() => {
    if (!isDrawerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(false, "menuButton");
    };
    // A wider window always shows the chat list, so there is no drawer to keep open.
    const layoutQuery = window.matchMedia(belowBreakpoint(BREAKPOINTS.smallDesktop));
    const closeOnLayoutChange = () => setDrawer(false, null);
    document.addEventListener("keydown", closeOnEscape);
    layoutQuery.addEventListener("change", closeOnLayoutChange);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      layoutQuery.removeEventListener("change", closeOnLayoutChange);
    };
  }, [isDrawerOpen, setDrawer]);

  const startNewChat = () => {
    // onStartNewChat then moves focus to the text box, or opens a warning that returns it here.
    setDrawer(false, isDrawerOpen ? "menuButton" : null);
    chatListProps.onStartNewChat();
  };
  const openChat = (chatId: string) => {
    setDrawer(false, "conversation");
    chatListProps.onOpenChat(chatId);
  };

  return (
    <div className="chat-layout">
      <ChatList
        {...chatListProps}
        id={drawerId}
        isDrawerOpen={isDrawerOpen}
        closeButtonRef={closeButtonRef}
        onCloseDrawer={closeDrawer}
        onStartNewChat={startNewChat}
        onOpenChat={openChat}
      />
      {isDrawerOpen && <div className="backdrop" onClick={closeDrawer} />}
      {/* D5: inert keeps keyboard focus inside the open drawer. */}
      <div className="chat-main" inert={isDrawerOpen}>
        <ChatHeader
          title={openChatTitle}
          canStartNewChat={chatListProps.newChatDisabledReason === undefined}
          onStartNewChat={startNewChat}
          isDrawerOpen={isDrawerOpen}
          drawerId={drawerId}
          onOpenDrawer={() => setDrawer(true, "closeButton")}
          menuButtonRef={menuButtonRef}
        />
        {notice}
        <main ref={conversationRef} className="conversation" tabIndex={-1}>
          <div className="column">{children}</div>
        </main>
        <div className="message-area">
          <div className="column">{messageArea}</div>
        </div>
      </div>
    </div>
  );
}
