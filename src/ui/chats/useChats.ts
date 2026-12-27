import { useRef, useState } from "react";
import type { ChatReply } from "@/shared/chatApi";
import type { MessageFormState } from "@/ui/messages/MessageArea";
import { sendMessage } from "@/ui/messages/sendMessage";
import { addExchange, createChat, selectContext } from "./chat";
import type { ChatStorage, SavedChats } from "./chatStorage";
import { EXAMPLE_QUESTIONS } from "./exampleQuestions";

/** Keeps the chats for the screen, and saves every change in the browser. */
export function useChats(saved: SavedChats) {
  const [chats, setChats] = useState(saved.chats); // Newest first.
  const currentChat = chats.find(({ isReadOnly }) => !isReadOnly);
  /** Missing on the Start screen. */
  const [openChatId, setOpenChatId] = useState(currentChat?.id);
  /** Updated by each action, so that "Today" and "Yesterday" stay right. */
  const [now, setNow] = useState(() => new Date());
  const [draft, setDraft] = useState(saved.draft?.text ?? "");
  const [sendingState, setSendingState] = useState<MessageFormState>(
    saved.draft?.wasSent
      ? { name: "failed", error: { code: "notAnswered" } } // The page closed too early.
      : { name: "ready" },
  );
  const [newestAnswer, setNewestAnswer] = useState<{ chatId: string; reply: ChatReply }>();
  // State changes only after a render, so a quick second Enter needs this.
  const isSendingRef = useRef(false);
  const { canSave, save } = useSaving(saved.storage);

  const changeDraft = (newDraft: string) => {
    setDraft(newDraft);
    setSendingState({ name: "ready" });
    void save((storage) => storage.saveDraft({ text: newDraft, wasSent: false }));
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
    void save((storage) => storage.saveDraft({ text: draft, wasSent: true }));

    const chat = currentChat ?? createChat();
    const result = await sendMessage({
      type: "message",
      message,
      context: selectContext(chat.messages),
      needsTitle: chat.title === undefined,
    });
    if ("error" in result) {
      isSendingRef.current = false;
      setSendingState({ name: "failed", error: result.error });
      void save((storage) => storage.saveDraft({ text: draft, wasSent: false }));
      return;
    }

    const { reply } = result;
    const savedChat = await save((storage) => storage.saveExchange(chat, message, reply));
    const updatedChat = savedChat ?? addExchange(chat, message, reply);
    isSendingRef.current = false;
    setChats((shownChats) => [updatedChat, ...shownChats.filter(({ id }) => id !== chat.id)]);
    setOpenChatId((openId) => openId ?? chat.id); // Someone reading a past chat stays there.
    setNewestAnswer({ chatId: chat.id, reply });
    setNow(new Date());
    setDraft("");
    setSendingState({ name: "ready" });
  };

  const startNewChat = () => {
    if (isSendingRef.current) return; // The reply must reach the chat that asked.
    if (currentChat) {
      setChats(chats.map((chat) => (chat === currentChat ? { ...chat, isReadOnly: true } : chat)));
      void save((storage) => storage.makeReadOnly(currentChat.id));
    }
    setOpenChatId(undefined);
    setNow(new Date());
  };

  const openChat = (chatId: string) => {
    setOpenChatId(chatId);
    setNewestAnswer(undefined); // Opening a chat must not announce its answer again.
    setNow(new Date());
  };

  return {
    chats,
    currentChat,
    openChatId,
    now,
    draft,
    sendingState,
    /** Set while the chat that has just been answered is open. */
    answerToAnnounce: newestAnswer?.chatId === openChatId ? newestAnswer?.reply : undefined,
    canSave,
    changeDraft,
    send,
    startNewChat,
    openChat,
  };
}

/** Stops saving after the first failure, so that a saved chat never has a gap in it. */
function useSaving(savedStorage: ChatStorage | undefined) {
  const storageRef = useRef(savedStorage);
  const [canSave, setCanSave] = useState(savedStorage !== undefined);

  const save = async <Result>(
    write: (storage: ChatStorage) => Promise<Result>,
  ): Promise<Result | undefined> => {
    if (!storageRef.current) return undefined;
    try {
      return await write(storageRef.current);
    } catch {
      storageRef.current = undefined;
      setCanSave(false);
      return undefined;
    }
  };
  return { canSave, save };
}
