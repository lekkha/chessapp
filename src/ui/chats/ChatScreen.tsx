"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { describePosition } from "@/chess/describePosition";
import { type ChessEngine, stockfishEngine } from "@/chess/engine";
import { formatDateAndTime } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { describeReply } from "@/ui/messages/CoachMessage";
import { MessageArea, type MessageAreaState } from "@/ui/messages/MessageArea";
import { describePauseEnd, PAUSE_TITLE } from "@/ui/messages/PausedNotice";
import { findOpenPosition, summariseChat } from "./chat";
import { ChatLayout } from "./ChatLayout";
import { loadSavedChats, type SavedChats } from "./chatStorage";
import { Conversation } from "./Conversation";
import { NewChatWarning } from "./NewChatWarning";
import { NotSavedNotice } from "./NotSavedNotice";
import { StartScreen } from "./StartScreen";
import { useChats } from "./useChats";

/** Shows nothing for a moment while the saved chats load, so that the Start screen never flashes. */
export function ChatScreen({ engine = stockfishEngine }: { engine?: ChessEngine }) {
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
    pauseEndsAt,
    limitReachedAt,
    canConfirmPosition,
    answerToAnnounce,
    canSave,
    changeDraft,
    send,
    confirmPosition,
    startNewChat,
    openChat,
  } = useChats(saved, engine);
  const [pauseEndAtFirst] = useState(pauseEndsAt);
  const [newChatCount, setNewChatCount] = useState(0);

  const shownChat = chats.find(({ id }) => id === openChatId);
  const pastChats = chats.filter(({ isReadOnly }) => isReadOnly);
  const isReadOnly = shownChat?.isReadOnly ?? false;

  const openPosition = shownChat && !isReadOnly ? findOpenPosition(shownChat.messages) : undefined;
  const isSending = sendingState.name === "sending";
  // Leaving the page now would lose the chat, or the reply that is on its way.
  const mustStayOpen = !canSave || isSending;

  const fillTextBox = (text: string, warning: string) => {
    if (isSending || pauseEndsAt) return;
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
      setNewChatCount((count) => count + 1);
      startNewChat();
    });
    textBoxRef.current?.focus();
  };

  const requestNewChat = () => {
    if (currentChat) setIsWarningOpen(true);
    else startNewChatAndFocus();
  };

  let newChatDisabledReason: string | undefined;
  if (pauseEndsAt) newChatDisabledReason = `Available ${formatDateAndTime(pauseEndsAt)}`;
  else if (isSending) newChatDisabledReason = WORDING.waitForAnswer;
  else if (!shownChat) newChatDisabledReason = WORDING.alreadyInNewChat;

  let messageAreaState: MessageAreaState = sendingState;
  if (isReadOnly) messageAreaState = { name: "readOnly", pauseEndsAt };
  else if (pauseEndsAt) {
    const startedWhileOpen = pauseEndsAt.getTime() !== pauseEndAtFirst?.getTime();
    messageAreaState = { name: "paused", pauseEndsAt, startedWhileOpen };
  }

  return (
    <>
      <ChatLayout
        currentChat={currentChat && summariseChat(currentChat)}
        pastChats={pastChats.map(summariseChat)}
        openChatId={openChatId}
        opensPrivacyInNewTab={mustStayOpen}
        now={now}
        openChatTitle={shownChat && summariseChat(shownChat).title}
        newChatDisabledReason={newChatDisabledReason}
        onStartNewChat={requestNewChat}
        onOpenChat={openChat}
        notice={!canSave && <NotSavedNotice />}
        messageArea={
          <MessageArea
            key={newChatCount} // A new chat gets a new box, so voice input stops.
            state={messageAreaState}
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
            limitReachedAt={limitReachedAt}
            positionActions={
              isReadOnly
                ? undefined
                : {
                    state: confirmationState,
                    isBusy: isSending,
                    isPaused: pauseEndsAt !== undefined,
                    canConfirm: canConfirmPosition,
                    onConfirm: () => void confirmPosition(),
                    onChange: changePosition,
                  }
            }
          />
        ) : (
          <StartScreen
            opensPrivacyInNewTab={mustStayOpen}
            areExamplesDisabled={pauseEndsAt !== undefined}
            onChooseExample={(question) => fillTextBox(question, WORDING.replaceDraft)}
          />
        )}
      </ChatLayout>
      {/* Always present, because screen readers announce only changes inside it. */}
      <div className="screen-reader-only" aria-live="polite">
        {/* The key makes a second answer with the same words count as a change. */}
        {answerToAnnounce && (
          <p key={shownChat?.messages.length}>
            {describeReply(answerToAnnounce)}
            {pauseEndsAt && ` ${PAUSE_TITLE}. ${describePauseEnd(pauseEndsAt)}`}
          </p>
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
