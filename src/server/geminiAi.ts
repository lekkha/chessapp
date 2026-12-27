import { z } from "zod";
import { CASTLING_RIGHTS, COLOURS, PIECE_TYPES } from "@/shared/boardData";
import { type ChatReply, chatReplySchema, type ChatRequest } from "@/shared/chatApi";
import { RULE_BOARD_NAMES, RULE_BOARDS } from "@/shared/exampleBoards";
import { RULES_EDITION } from "@/shared/rulesEdition";
import { AI_MODEL_HEAD_START_MS, AI_MODELS, TITLE_CHARACTER_LIMIT } from "@/shared/settings";
import { buildBoard } from "./buildBoard";
import { findArticleNumber } from "./chessRules";
import { COACH_INSTRUCTIONS } from "./coachInstructions";
import { firstSuccess } from "./firstSuccess";
import { logModelFailure } from "./logRequest";
import { nextPacificMidnight } from "./nextPacificMidnight";
import { AiBusyError, type AiService, FreeLimitReachedError } from "./services";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/**
 * Google uses the code "too_many_requests" for both limits, and only its message tells them apart:
 * "(limit: 20 requests per day on Free Tier)". Seen live on 27 December 2026.
 */
const DAILY_LIMIT_MESSAGE = /per day/i;

type MessageRequest = Extract<ChatRequest, { type: "message" }>;

const aiPieces = z.array(
  z.object({
    colour: z.enum(COLOURS),
    type: z.enum(PIECE_TYPES),
    square: z.string().describe("Such as e4"),
  }),
);

/**
 * What the AI fills in. It is one simple object, because Google refuses complex formats and small
 * models follow simple ones more reliably. toChatReply() then applies the strict shared format.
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
  article: z.string().nullable(),
  exampleBoard: z.enum(RULE_BOARD_NAMES).nullable(),
  board: z
    .object({
      pieces: aiPieces,
      move: z.string().nullable(),
      isMoveAllowed: z.boolean(),
      caption: z.string(),
    })
    .nullable(),
  position: z
    .object({
      pieces: aiPieces,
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
  headStartMs?: number;
}

/** L9: asks the models in order, and gives the first usable reply. */
export function createGeminiAi({
  apiKey,
  models = AI_MODELS,
  headStartMs = AI_MODEL_HEAD_START_MS,
}: Options): AiService {
  return {
    async reply(request, signal) {
      if (request.type === "explainMove") throw new Error("SCRUM-30 adds move explanations");

      const attempts = models.map((model) => async (modelSignal: AbortSignal) => {
        try {
          return await askModel(model, request, apiKey, modelSignal);
        } catch (error) {
          // A stopped model did not fail: another one answered first, or time ran out.
          if (!modelSignal.aborted) logModelFailure(model, describeFailure(error));
          throw error;
        }
      });
      try {
        return await firstSuccess({ attempts, headStartMs, signal });
      } catch (error) {
        throw error instanceof AggregateError ? summariseFailures(error.errors) : error;
      }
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
  return new GeminiLimitError(DAILY_LIMIT_MESSAGE.test(String(body?.error?.message)));
}

function toChatReply(answer: AiAnswer, needsTitle: boolean): ChatReply {
  const { type, text, position } = answer;
  const title = needsTitle ? cleanTitle(answer.title) : undefined;
  switch (type) {
    case "rulesAnswer": {
      const number = findArticleNumber(answer.article ?? "");
      const article = number && { number, inForceFrom: RULES_EDITION.inForceFrom };
      const board = chooseBoard(answer);
      return chatReplySchema.parse({ type, text, article, sources: [], board, title });
    }
    case "ruleNotFound":
    case "otherTopic":
      return chatReplySchema.parse({ type, text, title });
    case "positionToConfirm":
      return chatReplySchema.parse({ type, text, position });
    default:
      return chatReplySchema.parse({ type, text });
  }
}

function chooseBoard({ exampleBoard, board }: AiAnswer) {
  if (exampleBoard) return RULE_BOARDS[exampleBoard];
  return board ? buildBoard(board) : undefined;
}

/** H4: without a usable title, the browser uses the opening words of the question. */
function cleanTitle(title: string | null): string | undefined {
  const cleaned = title?.trim();
  return cleaned && cleaned.length <= TITLE_CHARACTER_LIMIT ? cleaned : undefined;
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
