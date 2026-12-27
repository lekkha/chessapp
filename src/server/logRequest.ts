interface RequestLog {
  outcome: string;
  status: number;
  durationMs: number;
}

/** L5: logs hold only timings, codes and counts. Never add message text or error details. */
export function logRequest({ outcome, status, durationMs }: RequestLog): void {
  console.info(JSON.stringify({ event: "chatRequest", outcome, status, durationMs }));
}

/** Never give it the topic or an error's own text. */
export function logSearchFailure(reason: "unsafe topic" | "too slow" | "no web answer"): void {
  console.warn(JSON.stringify({ event: "searchFailed", reason }));
}

/** For example, shows that a model name is wrong or a key has stopped working. */
export function logModelFailure(model: string, reason: string): void {
  console.warn(JSON.stringify({ event: "aiModelFailed", model, reason }));
}
