"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import { WORDING } from "@/shared/wording";
import { MessageArea } from "@/ui/messages/MessageArea";
import { countUserWords, summariseChat } from "./chat";
import { ChatLayout } from "./ChatLayout";
import { Conversation } from "./Conversation";
import { StartScreen } from "./StartScreen";
import { useChats } from "./useChats";

export function ChatScreen() {
  const textBoxRef = useRef<HTMLTextAreaElement>(null);
  const {
    chats,
    currentChatId,
    openChatId,
    now,
    draft,
    sendingState,
    changeDraft,
    send,
    startNewChat,
    openChat,
  } = useChats();

  const currentChat = chats.find(({ id }) => id === currentChatId);
  const shownChat = chats.find(({ id }) => id === openChatId);
  const pastChats = chats.filter((chat) => chat !== currentChat);
  const isReadOnly = shownChat !== undefined && shownChat !== currentChat;

  const chooseExample = (question: string) => {
    if (sendingState.name === "sending") return;
    const wouldLoseText = draft.trim() !== "" && draft !== question;
    if (wouldLoseText && !window.confirm(WORDING.replaceDraft)) return;
    changeDraft(question);
    textBoxRef.current?.focus();
  };

  const sendFromTextBox = () => {
    textBoxRef.current?.focus(); // The button is disabled while sending, so it would lose focus.
    void send();
  };

  const startNewChatAndFocus = () => {
    flushSync(startNewChat); // The text box can take focus only once it is on the page.
    textBoxRef.current?.focus();
  };

  let newChatDisabledReason: string | undefined;
  if (sendingState.name === "sending") newChatDisabledReason = WORDING.waitForAnswer;
  else if (!shownChat) newChatDisabledReason = WORDING.alreadyInNewChat;

  return (
    <ChatLayout
      currentChat={currentChat && summariseChat(currentChat)}
      pastChats={pastChats.map(summariseChat)}
      openChatId={openChatId}
      now={now}
      openChatTitle={shownChat && summariseChat(shownChat).title}
      newChatDisabledReason={newChatDisabledReason}
      onStartNewChat={startNewChatAndFocus}
      onOpenChat={openChat}
      messageArea={
        <MessageArea
          state={isReadOnly ? { name: "readOnly" } : sendingState}
          draft={draft}
          usedWordCount={countUserWords(chats)}
          onChangeDraft={changeDraft}
          onSend={sendFromTextBox}
          newChatDisabledReason={newChatDisabledReason}
          onStartNewChat={startNewChatAndFocus}
          textBoxRef={textBoxRef}
        />
      }
    >
      {shownChat ? (
        <Conversation messages={shownChat.messages} />
      ) : (
        <StartScreen onChooseExample={chooseExample} />
      )}
    </ChatLayout>
  );
}
