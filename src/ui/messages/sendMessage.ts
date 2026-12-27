import {
  type ChatReply,
  chatReplySchema,
  type ChatRequest,
  type ErrorCode,
  errorReplySchema,
} from "@/shared/chatApi";
import { REPLY_TIMEOUT_MS } from "@/shared/settings";

export interface MessageError {
  /**
   * "noReply": the server could not be reached or took too long.
   * "notAnswered": the page was closed or refreshed before the answer arrived.
   * "noBestMove": the chess engine failed (M6).
   * "paused": the word limit has been reached (L2).
   */
  code: ErrorCode | "noReply" | "notAnswered" | "noBestMove" | "paused";
  tryAgainAt?: Date;
}

export type SendResult = { reply: ChatReply } | { error: MessageError };

/** The only place that sends messages to the server. It never throws. */
export async function sendMessage(request: ChatRequest): Promise<SendResult> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(REPLY_TIMEOUT_MS),
    });
    body = parseJson(await response.text());
  } catch {
    return { error: { code: "noReply" } };
  }

  if (response.ok) {
    const reply = chatReplySchema.safeParse(body);
    return reply.success ? { reply: reply.data } : { error: { code: "serverError" } };
  }
  // L8: Vercel's firewall also sends 429, without our error format.
  if (response.status === 429) return { error: { code: "tooManyMessages" } };

  const refusal = errorReplySchema.safeParse(body);
  if (!refusal.success) return { error: { code: "serverError" } };
  const { code, tryAgainAt } = refusal.data.error;
  return { error: { code, tryAgainAt: tryAgainAt ? new Date(tryAgainAt) : undefined } };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
