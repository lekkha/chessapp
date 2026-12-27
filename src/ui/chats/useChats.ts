import { useEffect, useRef, useState } from "react";
import { describeBestMove } from "@/chess/bestMove";
import type { ChessEngine } from "@/chess/engine";
import { reviewReply } from "@/chess/reviewPosition";
import { toFen } from "@/chess/rulesLibrary";
import type { Position } from "@/shared/boardData";
import type { ChatReply } from "@/shared/chatApi";
import { REPLY_TIMEOUT_MS } from "@/shared/settings";
import type { MessageFormState } from "@/ui/messages/MessageArea";
import type { ConfirmationState } from "@/ui/messages/PositionCheck";
import { type MessageError, sendMessage, type SendResult } from "@/ui/messages/sendMessage";
import {
  addExchange,
  type Chat,
  createChat,
  type Exchange,
  findOpenPosition,
  isTypedConfirmation,
  selectContext,
} from "./chat";
import type { ChatStorage, SavedChats } from "./chatStorage";
import { EXAMPLE_QUESTIONS } from "./exampleQuestions";
import { addToUsage, findLimitReachedAt, findPauseEnd, findUsedWordCount } from "./usage";

/** Keeps the chats for the screen, and saves every change in the browser. */
export function useChats(saved: SavedChats, engine: ChessEngine) {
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
  const [confirmationState, setConfirmationState] = useState<ConfirmationState>({
    name: "waiting",
  });
  const [usage, setUsage] = useState(saved.usage);
  const [newestAnswer, setNewestAnswer] = useState<{ chatId: string; reply: ChatReply }>();
  // State changes only after a render, so a quick second Enter needs this.
  const isSendingRef = useRef(false);
  const { canSave, save } = useSaving(saved.storage);

  const pauseEndsAt = findPauseEnd(usage, now, false);
  useEffect(() => {
    if (!pauseEndsAt) return;
    // L3: the box returns without a refresh. Timers can be late after a computer has slept.
    const updateNow = () => setNow(new Date());
    const timer = setTimeout(updateNow, pauseEndsAt.getTime() - Date.now());
    document.addEventListener("visibilitychange", updateNow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateNow);
    };
  }, [pauseEndsAt, now]);

  const changeDraft = (newDraft: string) => {
    setDraft(newDraft);
    setSendingState({ name: "ready" });
    void save((storage) => storage.saveDraft({ text: newDraft, wasSent: false }));
  };

  /**
   * Gets a reply and saves it with its question. A failed request changes nothing (L7). It gives
   * "paused" if another tab has reached the word limit, and the screen then shows the pause.
   */
  const exchange = async (
    chat: Chat,
    { question, isConfirmation }: Pick<Exchange, "question" | "isConfirmation">,
    getReply: () => Promise<SendResult>,
  ): Promise<MessageError | "paused" | undefined> => {
    const sentAt = new Date();
    const newestUsage = (await save((storage) => storage.loadUsage())) ?? usage;
    setUsage(newestUsage);
    if (findPauseEnd(newestUsage, sentAt, isConfirmation)) {
      setNow(sentAt);
      return "paused";
    }

    const result = await getReply();
    if ("error" in result) return result.error;

    const newExchange: Exchange = {
      question,
      reply: reviewReply(result.reply),
      sentAt,
      isConfirmation,
    };
    const updated = (await save((storage) => storage.saveExchange(chat, newExchange))) ?? {
      chat: addExchange(chat, newExchange),
      usage: addToUsage(newestUsage, newExchange),
    };
    setChats((shownChats) => [updated.chat, ...shownChats.filter(({ id }) => id !== chat.id)]);
    setUsage(updated.usage);
    setOpenChatId((openId) => openId ?? chat.id); // Someone reading a past chat stays there.
    setNewestAnswer({ chatId: chat.id, reply: newExchange.reply });
    setNow(new Date());
    return undefined;
  };

  const send = async () => {
    if (isSendingRef.current) return;
    const message = draft.trim();
    if (message === "") {
      setSendingState({ name: "failed", error: { code: "emptyMessage" } });
      return;
    }
    if (currentChat && isTypedConfirmation(currentChat.messages, message)) {
      return confirmPosition(message);
    }

    isSendingRef.current = true;
    // Only the example is recognised, because the AI sorts the question when it replies.
    const isBestMoveRequest = message === EXAMPLE_QUESTIONS.bestMove.question;
    setSendingState({ name: "sending", isBestMoveRequest });
    setConfirmationState({ name: "waiting" });
    void save((storage) => storage.saveDraft({ text: draft, wasSent: true }));

    const chat = currentChat ?? createChat();
    const error = await exchange(chat, { question: message, isConfirmation: false }, () =>
      sendMessage({
        type: "message",
        message,
        context: selectContext(chat.messages),
        needsTitle: chat.title === undefined,
      }),
    );
    isSendingRef.current = false;
    if (error) {
      setSendingState(error === "paused" ? { name: "ready" } : { name: "failed", error });
      void save((storage) => storage.saveDraft({ text: draft, wasSent: false }));
      return;
    }
    setDraft("");
    setSendingState({ name: "ready" });
  };

  /** P5: with the button, or with "yes" typed in the message box. */
  const confirmPosition = async (typedMessage?: string) => {
    const position = currentChat && findOpenPosition(currentChat.messages)?.position;
    if (!position || isSendingRef.current) return;

    isSendingRef.current = true;
    setSendingState({ name: "sending", isBestMoveRequest: true });
    setConfirmationState({ name: "confirming" });
    const error = await exchange(
      currentChat,
      { question: typedMessage, isConfirmation: true },
      () => requestBestMove(engine, position, currentChat.title === undefined),
    );
    isSendingRef.current = false;
    setSendingState({ name: "ready" });
    setConfirmationState(
      error && error !== "paused" ? { name: "failed", error } : { name: "waiting" },
    );
    if (!error && typedMessage !== undefined) setDraft("");
  };

  const startNewChat = () => {
    if (isSendingRef.current) return; // The reply must reach the chat that asked.
    if (currentChat) {
      setChats(chats.map((chat) => (chat === currentChat ? { ...chat, isReadOnly: true } : chat)));
      void save((storage) => storage.makeReadOnly(currentChat.id));
    }
    setConfirmationState({ name: "waiting" });
    setOpenChatId(undefined);
    setNow(new Date());
  };

  const openChat = (chatId: string) => {
    setOpenChatId(chatId);
    // Otherwise the card would show its old error, and take focus, each time the chat opens.
    setConfirmationState((state) => (state.name === "failed" ? { name: "waiting" } : state));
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
    confirmationState,
    usedWordCount: findUsedWordCount(usage, now),
    /** Set during a pause. */
    pauseEndsAt,
    limitReachedAt: findLimitReachedAt(usage),
    /** L2: during a pause, only the position in the message that reached the limit. */
    canConfirmPosition: findPauseEnd(usage, now, true) === undefined,
    /** Set while the chat that has just been answered is open. */
    answerToAnnounce: newestAnswer?.chatId === openChatId ? newestAnswer?.reply : undefined,
    canSave,
    changeDraft,
    send,
    confirmPosition,
    startNewChat,
    openChat,
  };
}

/** M1, M6: the engine chooses the move, and the AI only explains it. */
async function requestBestMove(
  engine: ChessEngine,
  position: Position,
  needsTitle: boolean,
): Promise<SendResult> {
  let move: string;
  try {
    move = await engine.chooseMove(toFen(position), AbortSignal.timeout(REPLY_TIMEOUT_MS));
    if (!describeBestMove(position, move)) throw new Error("The engine's move is illegal"); // B4
  } catch {
    return { error: { code: "noBestMove" } };
  }
  const result = await sendMessage({ type: "explainMove", position, move, needsTitle });
  if ("error" in result) return result;
  if (result.reply.type !== "bestMove") return { error: { code: "serverError" } };
  return { reply: { ...result.reply, position, move } };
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
