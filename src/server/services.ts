import type { ChatRequest, Source } from "@/shared/chatApi";

/** Answers a request. The result is untrusted until it has been checked. */
export interface AiService {
  reply(request: ChatRequest, signal: AbortSignal): Promise<unknown>;
}

export interface SearchService {
  /** R3: receives a short chess topic, never the user's message. */
  findSources(topic: string, signal: AbortSignal): Promise<Source[]>;
}

/** L9: every AI model has reached its free limit. */
export class FreeLimitReachedError extends Error {
  constructor(readonly tryAgainAt: Date) {
    super("Free limit reached");
  }
}
