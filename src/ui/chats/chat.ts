import { describeBestMove } from "@/chess/bestMove";
import { describePosition } from "@/chess/describePosition";
import type { Position } from "@/shared/boardData";
import type { ChatReply, ChatRequest } from "@/shared/chatApi";
import { countWords } from "@/shared/countWords";
import { CONTEXT_MESSAGE_LIMIT, CONTEXT_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import type { ChatSummary } from "./chatSummary";

export type ChatMessage =
  | { author: "user"; text: string; sentAt?: Date }
  | { author: "coach"; reply: ChatReply; /** For a position (P5) */ isConfirmed?: boolean };

/** Saved in the browser in this form. */
export interface Chat {
  id: string;
  /** Missing until a question has been answered (H4). */
  title?: string;
  lastUsedAt: Date;
  /** H3: only one chat can continue. */
  isReadOnly: boolean;
  messages: ChatMessage[];
}

export function createChat(): Chat {
  return { id: crypto.randomUUID(), lastUsedAt: new Date(), isReadOnly: false, messages: [] };
}

/** A message and its reply. They are always saved together. */
export interface Exchange {
  /** Missing when the user confirmed a position with the button. */
  question?: string;
  reply: ChatReply;
  sentAt: Date;
  /** The user confirmed the newest position. */
  isConfirmation: boolean;
}

export function addExchange(chat: Chat, exchange: Exchange): Chat {
  const { question, reply, sentAt, isConfirmation } = exchange;
  const confirmedIndex = isConfirmation ? findOpenPosition(chat.messages)?.index : undefined;
  const messages: ChatMessage[] = chat.messages.map((message, index) =>
    index === confirmedIndex ? { ...message, isConfirmed: true } : message,
  );
  if (question !== undefined) messages.push({ author: "user", text: question, sentAt });
  messages.push({ author: "coach", reply });
  return {
    ...chat,
    title: chat.title ?? chooseTitle(messages, reply),
    lastUsedAt: new Date(),
    messages,
  };
}

interface OpenPosition {
  /** Its place in the chat. */
  index: number;
  position: Position;
}

/**
 * Finds the position that the user can still confirm. A later reply about a position replaces it,
 * but a rules question in between does not.
 */
export function findOpenPosition(messages: ChatMessage[]): OpenPosition | undefined {
  const index = messages.findLastIndex(
    (message) => message.author === "coach" && isAboutPosition(message.reply),
  );
  const message = messages[index];
  if (message?.author !== "coach" || message.isConfirmed) return undefined;
  if (message.reply.type !== "positionToConfirm") return undefined;
  return { index, position: message.reply.position };
}

function isAboutPosition({ type }: ChatReply): boolean {
  switch (type) {
    case "positionToConfirm":
    case "missingDetails":
    case "impossiblePosition":
    case "gameOver":
    case "bestMove":
      return true;
    default:
      return false;
  }
}

const YES = /^(yes|yep|yeah|y|correct|(yes,? )?(please|that[’']?s (right|correct)))[.!]*$/i;

/** P5: typing "yes" confirms a position, but only when the coach has just asked. */
export function isTypedConfirmation(messages: ChatMessage[], message: string): boolean {
  return YES.test(message) && findOpenPosition(messages)?.index === messages.length - 1;
}

/** H4: replies that ask for more about a position do not name the chat, so it stays "New chat". */
function chooseTitle(messages: ChatMessage[], reply: ChatReply): string | undefined {
  switch (reply.type) {
    case "missingDetails":
    case "impossiblePosition":
    case "positionToConfirm":
      return undefined;
    default: {
      const [firstMessage] = messages;
      const firstQuestion = firstMessage?.author === "user" ? firstMessage.text : "";
      const title = "title" in reply ? reply.title : undefined;
      return title ?? shortenToOpeningWords(firstQuestion);
    }
  }
}

const OPENING_CHARACTER_LIMIT = 40;

function shortenToOpeningWords(text: string): string {
  const line = text.trim().replace(/\s+/g, " ");
  if (line.length <= OPENING_CHARACTER_LIMIT) return line;
  const start = line.slice(0, OPENING_CHARACTER_LIMIT);
  const lastSpace = start.lastIndexOf(" ");
  return `${lastSpace > 0 ? start.slice(0, lastSpace) : start}…`;
}

type Context = Extract<ChatRequest, { type: "message" }>["context"];

/**
 * Chooses the newest messages that fit the limits, oldest first. The newest position always comes
 * along, because the user can still correct it after other questions.
 */
export function selectContext(messages: ChatMessage[]): Context {
  const positionIndex = messages.findLastIndex(
    (message) => message.author === "coach" && isAboutPosition(message.reply),
  );
  const newestFirst = messages.map((_message, index) => index).reverse();
  const chosen = new Map<number, Context[number]>();
  let wordCount = 0;
  for (const index of new Set([positionIndex, ...newestFirst])) {
    const message = messages[index];
    if (!message) continue; // There is no position.
    const text = message.author === "user" ? message.text : describeForAi(message.reply);
    wordCount += countWords(text);
    if (chosen.size === CONTEXT_MESSAGE_LIMIT || wordCount > CONTEXT_WORD_LIMIT) break;
    chosen.set(index, { author: message.author, text });
  }
  return [...chosen].sort(([a], [b]) => a - b).map(([, message]) => message);
}

/** Later corrections build on the position, so the AI needs it in words. */
function describeForAi(reply: ChatReply): string {
  if (reply.type === "positionToConfirm") {
    return `Is this your position? ${describePosition(reply.position)}`;
  }
  if (reply.type === "bestMove" && reply.position) {
    const move = describeBestMove(reply.position, reply.move);
    if (!move) return reply.text;
    return `The position: ${describePosition(reply.position)} The chess engine’s best move: ${move.inWords} (${move.notation}). ${reply.text}`;
  }
  if ("positionSoFar" in reply && reply.positionSoFar) {
    return `The position so far: ${reply.positionSoFar} ${reply.text}`;
  }
  return reply.text;
}

export function summariseChat({ id, title, lastUsedAt }: Chat): ChatSummary {
  return { id, title: title ?? WORDING.newChatTitle, lastUsedAt };
}
