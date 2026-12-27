"use client";

import { useState } from "react";
import { WORDING } from "@/shared/wording";
import { ChatLayout } from "./ChatLayout";
import { SAMPLE_CURRENT_CHAT, SAMPLE_NOW, SAMPLE_PAST_CHATS } from "./sampleChats";

/** Shows the layout with sample chats. SCRUM-8, 9, 12 and 16 add the real content. */
export function SampleChatScreen() {
  const [isNewChat, setIsNewChat] = useState(false);
  const [openChatId, setOpenChatId] = useState<string | undefined>(SAMPLE_CURRENT_CHAT.id);

  const currentChat = isNewChat ? undefined : SAMPLE_CURRENT_CHAT;
  const pastChats = isNewChat ? [SAMPLE_CURRENT_CHAT, ...SAMPLE_PAST_CHATS] : SAMPLE_PAST_CHATS;
  const openChat = [SAMPLE_CURRENT_CHAT, ...SAMPLE_PAST_CHATS].find(({ id }) => id === openChatId);
  const isStartScreen = openChat === undefined;

  return (
    <ChatLayout
      currentChat={currentChat}
      pastChats={pastChats}
      openChatId={openChatId}
      openChatTitle={openChat?.title}
      now={SAMPLE_NOW}
      newChatDisabledReason={isStartScreen ? WORDING.alreadyInNewChat : undefined}
      onStartNewChat={() => {
        setIsNewChat(true);
        setOpenChatId(undefined);
      }}
      onOpenChat={setOpenChatId}
      messageArea={<p className="muted">The message box is added in Sprint 2.</p>}
    >
      <p>{isStartScreen ? "The Start screen" : "The conversation"} is added in a later sprint.</p>
    </ChatLayout>
  );
}
