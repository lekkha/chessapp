interface RequestLog {
  outcome: string;
  status: number;
  durationMs: number;
}

/** L5: logs hold only timings, codes and counts. Never add message text or error details. */
export function logRequest({ outcome, status, durationMs }: RequestLog): void {
  console.info(JSON.stringify({ event: "chatRequest", outcome, status, durationMs }));
}
