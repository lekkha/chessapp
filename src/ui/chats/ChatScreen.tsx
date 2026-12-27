"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { describePosition } from "@/chess/describePosition";
import { type ChessEngine, unavailableEngine } from "@/chess/engine";
import { WORDING } from "@/shared/wording";
import { describeReply } from "@/ui/messages/CoachMessage";
import { MessageArea } from "@/ui/messages/MessageArea";
import { findOpenPosition, summariseChat } from "./chat";
import { ChatLayout } from "./ChatLayout";
import { loadSavedChats, type SavedChats } from "./chatStorage";
import { Conversation } from "./Conversation";
import { NewChatWarning } from "./NewChatWarning";
import { NotSavedNotice } from "./NotSavedNotice";
import { StartScreen } from "./StartScreen";
import { useChats } from "./useChats";

/** Shows nothing for a moment while the saved chats load, so that the Start screen never flashes. */
export function ChatScreen({ engine = unavailableEngine }: { engine?: ChessEngine }) {
  const [saved, setSaved] = useState<SavedChats>();
  useEffect(() => {
    void loadSavedChats().then(setSaved);
  }, []);
  return saved && <LoadedChatScreen saved={saved} engine={engine} />;
}

function LoadedChatScreen({ saved, engine }: { saved: SavedChats; engine: ChessEngine }) {
  const textBoxRef = useRef<HTMLTextAreaElement>(null);
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const {
    chats,
    currentChat,
    openChatId,
    now,
    draft,
    sendingState,
    confirmationState,
    usedWordCount,
    answerToAnnounce,
    canSave,
    changeDraft,
    send,
    confirmPosition,
    startNewChat,
    openChat,
  } = useChats(saved, engine);

  const shownChat = chats.find(({ id }) => id === openChatId);
  const pastChats = chats.filter(({ isReadOnly }) => isReadOnly);
  const isReadOnly = shownChat?.isReadOnly ?? false;

  const openPosition = shownChat && !isReadOnly ? findOpenPosition(shownChat.messages) : undefined;
  const isSending = sendingState.name === "sending";

  const fillTextBox = (text: string, warning: string) => {
    if (isSending) return;
    const wouldLoseText = draft.trim() !== "" && draft !== text;
    if (wouldLoseText && !window.confirm(warning)) return;
    changeDraft(text);
    textBoxRef.current?.focus();
  };

  const changePosition = () => {
    if (!openPosition) return;
    const text = `What’s my best move? ${describePosition(openPosition.position)}`;
    fillTextBox(text, WORDING.replaceDraftWithPosition);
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
  if (isSending) newChatDisabledReason = WORDING.waitForAnswer;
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
            placeholder={openPosition && WORDING.typeCorrection}
            usedWordCount={usedWordCount}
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
            startsAtTop={isReadOnly}
            positionActions={
              isReadOnly
                ? undefined
                : {
                    state: confirmationState,
                    isBusy: isSending,
                    onConfirm: () => void confirmPosition(),
                    onChange: changePosition,
                  }
            }
          />
        ) : (
          <StartScreen
            onChooseExample={(question) => fillTextBox(question, WORDING.replaceDraft)}
          />
        )}
      </ChatLayout>
      {/* Always present, because screen readers announce only changes inside it. */}
      <div className="screen-reader-only" aria-live="polite">
        {/* The key makes a second answer with the same words count as a change. */}
        {answerToAnnounce && (
          <p key={shownChat?.messages.length}>{describeReply(answerToAnnounce)}</p>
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
