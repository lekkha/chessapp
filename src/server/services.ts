import type { ChatRequest, Source } from "@/shared/chatApi";

/** Answers a request. The result is untrusted until it has been checked. */
export interface AiService {
  reply(request: ChatRequest, signal: AbortSignal): Promise<unknown>;
}

export interface WebPage {
  source: Source;
  /** Untrusted text from the page. */
  content: string;
}

export interface SearchService {
  /** R3: receives a short chess topic, never the user's message. */
  findPages(topic: string, signal: AbortSignal): Promise<WebPage[]>;
}

/** Every AI model is over a limit, but at least one limit is short, so waiting a moment may help. */
export class AiBusyError extends Error {}

/** L9: every AI model has reached its free limit. */
export class FreeLimitReachedError extends Error {
  constructor(readonly tryAgainAt: Date) {
    super("Free limit reached");
  }
}
