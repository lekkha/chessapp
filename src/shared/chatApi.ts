import { z } from "zod";
import { CONTEXT_MESSAGE_LIMIT } from "./settings";

/** The one format the browser and the server use to talk to each other. */

const contextMessage = z.strictObject({
  author: z.enum(["user", "coach"]),
  text: z.string(),
});

const position = z.string().min(1).max(100); // FEN. SCRUM-25 adds the full checks.
const move = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/); // Such as "e1e8" or "a7a8q"

export const chatRequestSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("message"),
    message: z.string(),
    context: z.array(contextMessage).max(CONTEXT_MESSAGE_LIMIT),
    needsTitle: z.boolean(),
  }),
  z.strictObject({
    type: z.literal("explainMove"),
    position,
    move,
    needsTitle: z.boolean(),
  }),
]);
export type ChatRequest = z.infer<typeof chatRequestSchema>;

const source = z.strictObject({
  title: z.string().min(1),
  url: z.url({ protocol: /^https?$/ }),
  publishedOn: z.iso.date().nullable(),
  mayBeOutOfDate: z.boolean(), // R6
});
export type Source = z.infer<typeof source>;

const article = z.strictObject({
  number: z.string().regex(/^\d+(\.\d+)*$/),
  inForceFrom: z.iso.date(),
});

const boardData = z.record(z.string(), z.unknown()); // A placeholder until SCRUM-25 defines it.
const text = z.string().min(1);
const title = z.string().min(1).optional(); // H4

export const chatReplySchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("rulesAnswer"),
    text,
    article: article.optional(),
    sources: z.array(source),
    board: boardData.optional(),
    title,
  }),
  z.strictObject({ type: z.literal("ruleNotFound"), text, title }),
  z.strictObject({ type: z.literal("otherTopic"), text, title }),
  z.strictObject({ type: z.literal("missingDetails"), text }),
  z.strictObject({ type: z.literal("impossiblePosition"), text }),
  z.strictObject({ type: z.literal("positionToConfirm"), text, position, board: boardData }),
  z.strictObject({ type: z.literal("bestMove"), text, move, board: boardData, title }),
]);
export type ChatReply = z.infer<typeof chatReplySchema>;

/** One code for each error the message area can show, and one for a country we cannot serve. */
export const ERROR_CODES = [
  "emptyMessage",
  "messageTooLong",
  "invalidRequest",
  "tooManyMessages", // L8: Vercel's firewall sends this 429, so go by its status, not its body.
  "freeLimitReached",
  "serverError",
  "countryNotServed",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const errorReplySchema = z.strictObject({
  error: z.strictObject({
    code: z.enum(ERROR_CODES),
    tryAgainAt: z.iso.datetime().optional(),
  }),
});
export type ErrorReply = z.infer<typeof errorReplySchema>;
