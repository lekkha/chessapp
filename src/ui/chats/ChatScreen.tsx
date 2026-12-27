"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ChatReply } from "@/shared/chatApi";
import { WORDING } from "@/shared/wording";
import { toPlainText } from "@/ui/messages/AnswerText";
import { MessageArea } from "@/ui/messages/MessageArea";
import { countUserWords, summariseChat } from "./chat";
import { ChatLayout } from "./ChatLayout";
import { loadSavedChats, type SavedChats } from "./chatStorage";
import { Conversation } from "./Conversation";
import { NewChatWarning } from "./NewChatWarning";
import { NotSavedNotice } from "./NotSavedNotice";
import { StartScreen } from "./StartScreen";
import { useChats } from "./useChats";

/** Shows nothing for a moment while the saved chats load, so that the Start screen never flashes. */
export function ChatScreen() {
  const [saved, setSaved] = useState<SavedChats>();
  useEffect(() => {
    void loadSavedChats().then(setSaved);
  }, []);
  return saved && <LoadedChatScreen saved={saved} />;
}

function LoadedChatScreen({ saved }: { saved: SavedChats }) {
  const textBoxRef = useRef<HTMLTextAreaElement>(null);
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const {
    chats,
    currentChat,
    openChatId,
    now,
    draft,
    sendingState,
    answerToAnnounce,
    canSave,
    changeDraft,
    send,
    startNewChat,
    openChat,
  } = useChats(saved);

  const shownChat = chats.find(({ id }) => id === openChatId);
  const pastChats = chats.filter(({ isReadOnly }) => isReadOnly);
  const isReadOnly = shownChat?.isReadOnly ?? false;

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
    // The text box can take focus only once it is on the page.
    flushSync(() => {
      setIsWarningOpen(false);
      startNewChat();
    });
    textBoxRef.current?.focus();
  };

  const requestNewChat = () => {
    if (currentChat) setIsWarningOpen(true);
    else startNewChatAndFocus();
  };

  let newChatDisabledReason: string | undefined;
  if (sendingState.name === "sending") newChatDisabledReason = WORDING.waitForAnswer;
  else if (!shownChat) newChatDisabledReason = WORDING.alreadyInNewChat;

  return (
    <>
      <ChatLayout
        currentChat={currentChat && summariseChat(currentChat)}
        pastChats={pastChats.map(summariseChat)}
        openChatId={openChatId}
        now={now}
        openChatTitle={shownChat && summariseChat(shownChat).title}
        newChatDisabledReason={newChatDisabledReason}
        onStartNewChat={requestNewChat}
        onOpenChat={openChat}
        notice={!canSave && <NotSavedNotice />}
        messageArea={
          <MessageArea
            state={isReadOnly ? { name: "readOnly" } : sendingState}
            draft={draft}
            usedWordCount={countUserWords(chats)}
            onChangeDraft={changeDraft}
            onSend={sendFromTextBox}
            newChatDisabledReason={newChatDisabledReason}
            onStartNewChat={requestNewChat}
            textBoxRef={textBoxRef}
          />
        }
      >
        {shownChat ? (
          <Conversation
            key={shownChat.id}
            messages={shownChat.messages}
            startsAtTop={shownChat.isReadOnly}
          />
        ) : (
          <StartScreen onChooseExample={chooseExample} />
        )}
      </ChatLayout>
      {/* Always present, because screen readers announce only changes inside it. */}
      <div className="screen-reader-only" aria-live="polite">
        {/* The key makes a second answer with the same words count as a change. */}
        {answerToAnnounce && (
          <p key={shownChat?.messages.length}>{describeAnswer(answerToAnnounce)}</p>
        )}
      </div>
      {isWarningOpen && (
        <NewChatWarning
          onConfirm={startNewChatAndFocus}
          onKeepChat={() => setIsWarningOpen(false)}
        />
      )}
    </>
  );
}

function describeAnswer(reply: ChatReply): string {
  const text = toPlainText(reply.text);
  return reply.type === "ruleNotFound" ? `${WORDING.ruleNotFound}. ${text}` : text;
}
