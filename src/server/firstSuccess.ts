interface Options<Result> {
  /** Started in this order. */
  attempts: ((signal: AbortSignal) => Promise<Result>)[];
  /** How long each attempt runs alone before the next one starts beside it. */
  headStartMs: number;
  signal: AbortSignal;
}

/**
 * Gives the first success and stops the other attempts. The next attempt starts when one fails or
 * is slow. If all fail, it throws an AggregateError with every failure.
 */
export async function firstSuccess<Result>({
  attempts,
  headStartMs,
  signal,
}: Options<Result>): Promise<Result> {
  const stop = new AbortController();
  const attemptSignal = AbortSignal.any([signal, stop.signal]);
  const failures: unknown[] = [];
  let startedCount = 0;
  let headStart: ReturnType<typeof setTimeout> | undefined;

  try {
    return await new Promise<Result>((resolve, reject) => {
      const startNext = () => {
        clearTimeout(headStart);
        const attempt = attempts[startedCount];
        if (!attempt) return;
        startedCount += 1;
        headStart = setTimeout(startNext, headStartMs);
        attempt(attemptSignal).then(resolve, (error: unknown) => {
          failures.push(error);
          // Also true once another attempt has won. Rejecting then changes nothing.
          if (attemptSignal.aborted) reject(attemptSignal.reason);
          else if (failures.length === attempts.length) reject(new AggregateError(failures));
          else startNext();
        });
      };
      startNext();
    });
  } finally {
    clearTimeout(headStart);
    stop.abort();
  }
}
