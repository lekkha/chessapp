import { useRef, useState } from "react";
import type { ChatReply } from "@/shared/chatApi";
import type { MessageFormState } from "@/ui/messages/MessageArea";
import { sendMessage } from "@/ui/messages/sendMessage";
import type { Chat, ChatMessage } from "./chat";
import { EXAMPLE_QUESTIONS } from "./exampleQuestions";

interface ChatsState {
  /** Newest first. */
  chats: Chat[];
  /** The only chat that can continue (H3). Missing until a new chat has its first answer. */
  currentChatId?: string;
  /** Missing on the Start screen. */
  openChatId?: string;
  /** Updated by each action, so that "Today" and "Yesterday" stay right. */
  now: Date;
}

/** Keeps the chats in memory. SCRUM-16 saves them in the browser. */
export function useChats() {
  const [{ chats, currentChatId, openChatId, now }, setChatsState] = useState<ChatsState>(() => ({
    chats: [],
    now: new Date(),
  }));
  const [draft, setDraft] = useState("");
  const [sendingState, setSendingState] = useState<MessageFormState>({ name: "ready" });
  // State changes only after a render, so a quick second Enter needs this.
  const isSendingRef = useRef(false);

  const currentChat = chats.find(({ id }) => id === currentChatId);

  const changeDraft = (newDraft: string) => {
    setDraft(newDraft);
    setSendingState({ name: "ready" });
  };

  const send = async () => {
    if (isSendingRef.current) return;
    const message = draft.trim();
    if (message === "") {
      setSendingState({ name: "failed", error: { code: "emptyMessage" } });
      return;
    }

    isSendingRef.current = true;
    // Only the example is recognised, because the AI sorts the question when it replies.
    const isBestMoveRequest = message === EXAMPLE_QUESTIONS.bestMove.question;
    setSendingState({ name: "sending", isBestMoveRequest });
    const result = await sendMessage({
      type: "message",
      message,
      context: [], // SCRUM-12 adds the recent messages.
      needsTitle: currentChat?.title === undefined,
    });
    isSendingRef.current = false;

    if ("error" in result) {
      setSendingState({ name: "failed", error: result.error });
      return;
    }
    setChatsState((state) => addExchange(state, message, result.reply));
    setDraft("");
    setSendingState({ name: "ready" });
  };

  const startNewChat = () => {
    if (isSendingRef.current) return; // The reply must reach the chat that asked.
    setChatsState({ chats, now: new Date() });
  };

  return {
    chats,
    currentChatId,
    openChatId,
    now,
    draft,
    sendingState,
    changeDraft,
    send,
    startNewChat,
    openChat: (chatId: string) =>
      setChatsState((state) => ({ ...state, openChatId: chatId, now: new Date() })),
  };
}

function addExchange(state: ChatsState, question: string, reply: ChatReply): ChatsState {
  const { chats, currentChatId, openChatId } = state;
  const title = "title" in reply ? reply.title : undefined;
  const newMessages: ChatMessage[] = [
    { author: "user", text: question },
    { author: "coach", reply },
  ];
  const now = new Date();

  if (currentChatId === undefined) {
    const id = `chat-${chats.length + 1}`;
    return {
      chats: [{ id, title, lastUsedAt: now, messages: newMessages }, ...chats],
      currentChatId: id,
      openChatId: openChatId ?? id, // Someone reading a past chat is not moved away from it.
      now,
    };
  }
  return {
    ...state,
    now,
    chats: chats.map((chat) =>
      chat.id === currentChatId
        ? {
            ...chat,
            title: chat.title ?? title,
            lastUsedAt: now,
            messages: [...chat.messages, ...newMessages],
          }
        : chat,
    ),
  };
}
