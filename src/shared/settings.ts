/** Limits agreed in the product spec. Change them here only. */

export const USAGE_WORD_LIMIT = 20_000; // L1
export const PAUSE_HOURS = 24; // L2
export const MESSAGE_WORD_LIMIT = 1_000;
export const CONTEXT_MESSAGE_LIMIT = 4;
export const CONTEXT_WORD_LIMIT = 500;
export const REPLY_TIMEOUT_MS = 30_000;

/** L9: tried in this order. SCRUM-20 confirms the order and leaves out any that are not good enough. */
export const AI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
/** Three tries must fit inside REPLY_TIMEOUT_MS. */
export const AI_MODEL_TIMEOUT_MS = 9_000;

/** Words are split at spaces, so a "word" can be any length. This stops huge requests. */
export const REQUEST_CHARACTER_LIMIT = 64_000;
