import { z } from "zod";
import { boardDataSchema, moveSchema, positionSchema } from "./boardData";
import { CONTEXT_MESSAGE_LIMIT } from "./settings";

/** The one format the browser and the server use to talk to each other. */

const contextMessage = z.strictObject({
  author: z.enum(["user", "coach"]),
  text: z.string(),
});

export const chatRequestSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("message"),
    message: z.string(),
    context: z.array(contextMessage).max(CONTEXT_MESSAGE_LIMIT),
    needsTitle: z.boolean(),
  }),
  z.strictObject({
    type: z.literal("explainMove"),
    position: positionSchema,
    move: moveSchema,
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

const text = z.string().min(1);
const title = z.string().min(1).optional(); // H4

export const chatReplySchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("rulesAnswer"),
    text,
    article: article.optional(),
    sources: z.array(source),
    board: boardDataSchema.optional().catch(undefined), // B3: a broken board never blocks the text
    title,
  }),
  z.strictObject({ type: z.literal("ruleNotFound"), text, title }),
  z.strictObject({ type: z.literal("otherTopic"), text, title }),
  z.strictObject({ type: z.literal("missingDetails"), text }),
  z.strictObject({ type: z.literal("impossiblePosition"), text }),
  z.strictObject({ type: z.literal("positionToConfirm"), text, position: positionSchema }),
  z.strictObject({ type: z.literal("bestMove"), text, move: moveSchema, title }),
]);
export type ChatReply = z.infer<typeof chatReplySchema>;

/** One code for each error the message area can show, and one for a country we cannot serve. */
export const ERROR_CODES = [
  "emptyMessage",
  "messageTooLong",
  "invalidRequest",
  "tooManyMessages", // L8: Vercel's firewall also sends 429, so go by the status, not the body.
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
