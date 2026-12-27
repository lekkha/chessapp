/** Limits agreed in the product spec. Change them here only. */

export const USAGE_WORD_LIMIT = 20_000; // L1
export const PAUSE_HOURS = 24; // L2
export const MESSAGE_WORD_LIMIT = 1_000;
export const CONTEXT_MESSAGE_LIMIT = 4;
export const CONTEXT_WORD_LIMIT = 500;
export const REPLY_TIMEOUT_MS = 30_000;

/** M1: how long the engine thinks. Chosen in the trial (SCRUM-21). */
export const ENGINE_MOVE_TIME_MS = 1_000;

/**
 * L9: tried in this order. 3.1 Flash-Lite comes before 3.5 because it was faster in the trial:
 * 13 of 16 answers within 5 seconds, against 5 of 16.
 */
export const AI_MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
/** A busy model can take over 10 seconds, so after this long the next one starts beside it. */
export const AI_MODEL_HEAD_START_MS = 3_000;

/** R7: after this long, a web answer is given up, so "rule not found" arrives before the time limit. */
export const WEB_ANSWER_DEADLINE_MS = 26_000;
export const WEB_PAGE_LIMIT = 5;
export const WEB_PAGE_CHARACTER_LIMIT = 1_500;
export const SEARCH_TOPIC_CHARACTER_LIMIT = 100;

export const TITLE_CHARACTER_LIMIT = 60;

/** Words are split at spaces, so a "word" can be any length. This stops huge requests. */
export const REQUEST_CHARACTER_LIMIT = 64_000;
