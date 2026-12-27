import type { ChatReply, ChatRequest } from "@/shared/chatApi";
import { countWords } from "@/shared/countWords";
import { CONTEXT_MESSAGE_LIMIT, CONTEXT_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import type { ChatSummary } from "./chatSummary";

export type ChatMessage = { author: "user"; text: string } | { author: "coach"; reply: ChatReply };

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

export function addExchange(chat: Chat, question: string, reply: ChatReply): Chat {
  const messages: ChatMessage[] = [
    ...chat.messages,
    { author: "user", text: question },
    { author: "coach", reply },
  ];
  return {
    ...chat,
    title: chat.title ?? chooseTitle(messages, reply),
    lastUsedAt: new Date(),
    messages,
  };
}

/** H4: replies without a title field are not answers yet, so the chat stays "New chat". */
function chooseTitle(messages: ChatMessage[], reply: ChatReply): string | undefined {
  switch (reply.type) {
    case "missingDetails":
    case "impossiblePosition":
    case "positionToConfirm":
      return undefined;
    default: {
      const [firstMessage] = messages;
      const firstQuestion = firstMessage?.author === "user" ? firstMessage.text : "";
      return reply.title ?? shortenToOpeningWords(firstQuestion);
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

/** Chooses the newest messages that fit the limits, oldest first. */
export function selectContext(messages: ChatMessage[]): Context {
  const context: Context = [];
  let wordCount = 0;
  for (const message of messages.slice(-CONTEXT_MESSAGE_LIMIT).reverse()) {
    const text = message.author === "user" ? message.text : message.reply.text;
    wordCount += countWords(text);
    if (wordCount > CONTEXT_WORD_LIMIT) break;
    context.unshift({ author: message.author, text });
  }
  return context;
}

export function summariseChat({ id, title, lastUsedAt }: Chat): ChatSummary {
  return { id, title: title ?? WORDING.newChatTitle, lastUsedAt };
}

/** L1: only the user's words count. */
export function countUserWords(chats: Chat[]): number {
  return chats
    .flatMap(({ messages }) => messages)
    .reduce((sum, message) => sum + (message.author === "user" ? countWords(message.text) : 0), 0);
}
