import type { ChatReply } from "@/shared/chatApi";
import { countWords } from "@/shared/countWords";
import { WORDING } from "@/shared/wording";
import type { ChatSummary } from "./chatSummary";

export type ChatMessage = { author: "user"; text: string } | { author: "coach"; reply: ChatReply };

export interface Chat {
  id: string;
  /** Missing until the AI has written one (H4). */
  title?: string;
  lastUsedAt: Date;
  messages: ChatMessage[];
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
