import { z } from "zod";
import { AI_MODEL_HEAD_START_MS, AI_MODELS } from "@/shared/settings";
import { firstSuccess } from "./firstSuccess";
import { logModelFailure } from "./logRequest";
import { nextPacificMidnight } from "./nextPacificMidnight";
import { AiBusyError, FreeLimitReachedError } from "./services";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/**
 * Google uses the code "too_many_requests" for both limits, and only its message tells them apart:
 * "(limit: 20 requests per day on Free Tier)". Seen live on 27 December 2026.
 */
const DAILY_LIMIT_MESSAGE = /per day/i;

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

export interface GeminiOptions {
  apiKey: string;
  models?: readonly string[];
  headStartMs?: number;
}

interface GeminiTask<Answer, Result> {
  instructions: string;
  /** Untrusted: it can hold text from users and web pages. */
  input: unknown;
  /** Keep it simple, because Google refuses complex formats. */
  answerSchema: z.ZodType<Answer>;
  /** If it throws, the next model is asked. */
  toResult: (answer: Answer) => Result;
  signal: AbortSignal;
}

export type AskGemini = <Answer, Result>(task: GeminiTask<Answer, Result>) => Promise<Result>;

/** L9: asks the models in order, and gives the first usable answer. */
export function createGeminiClient({
  apiKey,
  models = AI_MODELS,
  headStartMs = AI_MODEL_HEAD_START_MS,
}: GeminiOptions): AskGemini {
  return async (task) => {
    const attempts = models.map((model) => async (modelSignal: AbortSignal) => {
      try {
        return await askModel(model, { ...task, signal: modelSignal }, apiKey);
      } catch (error) {
        // A stopped model did not fail: another one answered first, or time ran out.
        if (!modelSignal.aborted) logModelFailure(model, describeFailure(error));
        throw error;
      }
    });
    try {
      return await firstSuccess({ attempts, headStartMs, signal: task.signal });
    } catch (error) {
      throw error instanceof AggregateError ? summariseFailures(error.errors) : error;
    }
  };
}

async function askModel<Answer, Result>(
  model: string,
  { instructions, input, answerSchema, toResult, signal }: GeminiTask<Answer, Result>,
  apiKey: string,
): Promise<Result> {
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
      system_instruction: instructions,
      input: JSON.stringify(input),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: z.toJSONSchema(answerSchema),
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
  return toResult(answerSchema.parse(JSON.parse(answerText)));
}

async function readLimitError(response: Response): Promise<GeminiLimitError> {
  const body = await response.json().catch(() => null);
  return new GeminiLimitError(DAILY_LIMIT_MESSAGE.test(String(body?.error?.message)));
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
