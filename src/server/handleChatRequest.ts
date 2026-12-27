import { describeBestMove } from "@/chess/bestMove";
import {
  type ChatReply,
  chatReplySchema,
  type ChatRequest,
  chatRequestSchema,
  type ErrorCode,
} from "@/shared/chatApi";
import { countWords } from "@/shared/countWords";
import {
  CONTEXT_WORD_LIMIT,
  MESSAGE_WORD_LIMIT,
  REPLY_TIMEOUT_MS,
  REQUEST_CHARACTER_LIMIT,
} from "@/shared/settings";
import { errorResponse } from "./errorResponse";
import { logRequest } from "./logRequest";
import { AiBusyError, type AiService, FreeLimitReachedError } from "./services";

interface Options {
  ai: AiService;
  timeoutMs?: number;
}

/** Checks a request, asks the AI and sends the whole checked reply at once. */
export async function handleChatRequest(
  httpRequest: Request,
  { ai, timeoutMs = REPLY_TIMEOUT_MS }: Options,
): Promise<Response> {
  const startedAt = Date.now();
  const { response, outcome } = await answer(httpRequest, ai, timeoutMs);
  logRequest({ outcome, status: response.status, durationMs: Date.now() - startedAt });
  return response;
}

async function answer(
  httpRequest: Request,
  ai: AiService,
  timeoutMs: number,
): Promise<{ response: Response; outcome: string }> {
  const checked = checkRequest(await readJson(httpRequest));
  if ("errorCode" in checked) return refuse(checked.errorCode);

  try {
    const reply = await askAi(ai, checked.request, timeoutMs);
    return { response: Response.json(reply), outcome: reply.type };
  } catch (error) {
    if (error instanceof FreeLimitReachedError) return refuse("freeLimitReached", error.tryAgainAt);
    if (error instanceof AiBusyError) return refuse("tooManyMessages");
    return refuse("serverError"); // The cause stays out of the reply and the logs (L5).
  }
}

function refuse(code: ErrorCode, tryAgainAt?: Date) {
  return { response: errorResponse(code, tryAgainAt), outcome: code };
}

async function readJson(httpRequest: Request): Promise<unknown> {
  try {
    const body = await httpRequest.text();
    return body.length > REQUEST_CHARACTER_LIMIT ? undefined : JSON.parse(body);
  } catch {
    return undefined;
  }
}

function checkRequest(body: unknown): { request: ChatRequest } | { errorCode: ErrorCode } {
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return { errorCode: "invalidRequest" };

  const request = parsed.data;
  if (request.type === "message") {
    const wordCount = countWords(request.message);
    if (wordCount === 0) return { errorCode: "emptyMessage" };
    if (wordCount > MESSAGE_WORD_LIMIT) return { errorCode: "messageTooLong" };

    const contextWordCount = request.context.reduce((sum, { text }) => sum + countWords(text), 0);
    if (contextWordCount > CONTEXT_WORD_LIMIT) return { errorCode: "invalidRequest" };
  } else if (!describeBestMove(request.position, request.move)) {
    return { errorCode: "invalidRequest" }; // B4: the move is illegal.
  }
  return { request };
}

async function askAi(ai: AiService, request: ChatRequest, timeoutMs: number): Promise<ChatReply> {
  const signal = AbortSignal.timeout(timeoutMs);
  // The race ends the wait even if a service ignores the signal.
  const timedOut = new Promise<never>((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  return chatReplySchema.parse(await Promise.race([ai.reply(request, signal), timedOut]));
}
