import { z } from "zod";
import { CASTLING_RIGHTS, COLOURS, PIECE_TYPES } from "@/shared/boardData";
import { type ChatReply, chatReplySchema, type ChatRequest } from "@/shared/chatApi";
import { AI_MODEL_TIMEOUT_MS, AI_MODELS } from "@/shared/settings";
import { COACH_INSTRUCTIONS } from "./coachInstructions";
import { logModelFailure } from "./logRequest";
import { nextPacificMidnight } from "./nextPacificMidnight";
import { AiBusyError, type AiService, FreeLimitReachedError } from "./services";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/** From Google's API error list. Every other 429 is a short limit. SCRUM-20 confirms this live. */
const DAILY_LIMIT_CODE = "quota_exceeded";

type MessageRequest = Extract<ChatRequest, { type: "message" }>;

/**
 * What the AI fills in. It is one flat object, which small models follow more reliably.
 * toChatReply() then applies the strict shared format.
 */
const aiAnswerSchema = z.object({
  type: z.enum([
    "rulesAnswer",
    "ruleNotFound",
    "otherTopic",
    "missingDetails",
    "impossiblePosition",
    "positionToConfirm",
  ]),
  text: z.string(),
  title: z.string().nullable(),
  position: z
    .object({
      pieces: z.array(
        z.object({
          colour: z.enum(COLOURS),
          type: z.enum(PIECE_TYPES),
          square: z.string().describe("Such as e4"),
        }),
      ),
      sideToMove: z.enum(COLOURS),
      castlingRights: z.array(z.enum(CASTLING_RIGHTS)).describe("Only rights the user stated"),
      enPassantSquare: z.string().nullable(),
    })
    .nullable(),
});
type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The parts of Gemini's response that we use. */
const geminiResponseSchema = z.object({
  steps: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
});

class GeminiStatusError extends Error {
  constructor(readonly status: number) {
    super("Gemini request failed");
  }
}

class GeminiLimitError extends Error {
  constructor(readonly isForToday: boolean) {
    super("Gemini limit reached");
  }
}

interface Options {
  apiKey: string;
  models?: readonly string[];
  modelTimeoutMs?: number;
}

/** L9: tries each model once, in order, until one gives a usable reply. */
export function createGeminiAi({
  apiKey,
  models = AI_MODELS,
  modelTimeoutMs = AI_MODEL_TIMEOUT_MS,
}: Options): AiService {
  return {
    async reply(request, signal) {
      if (request.type === "explainMove") throw new Error("SCRUM-30 adds move explanations");

      const failures: unknown[] = [];
      for (const model of models) {
        const modelSignal = AbortSignal.any([signal, AbortSignal.timeout(modelTimeoutMs)]);
        try {
          return await askModel(model, request, apiKey, modelSignal);
        } catch (error) {
          signal.throwIfAborted();
          failures.push(error);
          logModelFailure(model, describeFailure(error));
        }
      }
      throw summariseFailures(failures);
    },
  };
}

async function askModel(
  model: string,
  request: MessageRequest,
  apiKey: string,
  signal: AbortSignal,
): Promise<ChatReply> {
  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
      "Api-Revision": API_REVISION,
    },
    body: JSON.stringify({
      model,
      store: false, // Google keeps each conversation unless this is off.
      system_instruction: COACH_INSTRUCTIONS,
      input: JSON.stringify({
        earlierMessages: request.context,
        newMessage: request.message,
      }),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: z.toJSONSchema(aiAnswerSchema),
      },
      generation_config: { thinking_level: "low" }, // Less thinking gives faster answers.
    }),
    signal,
  });
  if (response.status === 429) throw await readLimitError(response);
  if (!response.ok) throw new GeminiStatusError(response.status);

  const { steps } = geminiResponseSchema.parse(await response.json());
  const answerText = steps
    .filter(({ type }) => type === "model_output")
    .flatMap(({ content }) => content ?? [])
    .map(({ text }) => text ?? "")
    .join("");
  return toChatReply(aiAnswerSchema.parse(JSON.parse(answerText)), request.needsTitle);
}

async function readLimitError(response: Response): Promise<GeminiLimitError> {
  const body = await response.json().catch(() => null);
  return new GeminiLimitError(body?.error?.code === DAILY_LIMIT_CODE);
}

function toChatReply({ type, text, title, position }: AiAnswer, needsTitle: boolean): ChatReply {
  const titleToUse = needsTitle && title ? title : undefined;
  switch (type) {
    case "rulesAnswer":
      return chatReplySchema.parse({ type, text, sources: [], title: titleToUse });
    case "ruleNotFound":
    case "otherTopic":
      return chatReplySchema.parse({ type, text, title: titleToUse });
    case "positionToConfirm":
      return chatReplySchema.parse({ type, text, position });
    default:
      return chatReplySchema.parse({ type, text });
  }
}

/** Never gives the error itself, because its text could quote a message (L5). */
function describeFailure(error: unknown): string {
  if (error instanceof GeminiLimitError) return error.isForToday ? "daily limit" : "short limit";
  if (error instanceof GeminiStatusError) return `status ${error.status}`;
  return "no usable reply";
}

function summariseFailures(failures: unknown[]): Error {
  const limitErrors = failures.filter((failure) => failure instanceof GeminiLimitError);
  if (limitErrors.length < failures.length) return new Error("No AI model gave a usable reply");
  return limitErrors.every(({ isForToday }) => isForToday)
    ? new FreeLimitReachedError(nextPacificMidnight(new Date()))
    : new AiBusyError();
}
