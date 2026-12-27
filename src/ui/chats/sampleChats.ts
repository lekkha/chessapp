import type { ChatSummary } from "./chatSummary";

/** Sample data. SCRUM-16 replaces it with the chats saved in the browser. */
export const SAMPLE_NOW = new Date(2026, 11, 27, 15, 40);

export const SAMPLE_CURRENT_CHAT: ChatSummary = {
  id: "castling",
  title: "How castling works",
  lastUsedAt: SAMPLE_NOW,
};

export const SAMPLE_PAST_CHATS: ChatSummary[] = [
  { id: "stalemate", title: "Why stalemate is a draw", lastUsedAt: new Date(2026, 11, 26, 12) },
  { id: "en-passant", title: "What en passant means", lastUsedAt: new Date(2026, 11, 21, 12) },
  { id: "promotion", title: "How pawns promote", lastUsedAt: new Date(2026, 11, 18, 12) },
];
