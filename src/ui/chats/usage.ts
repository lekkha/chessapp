import { countWords } from "@/shared/countWords";
import { PAUSE_HOURS, USAGE_WORD_LIMIT } from "@/shared/settings";
import type { Exchange } from "./chat";

const PAUSE_MS = PAUSE_HOURS * 60 * 60 * 1000;

/** L4: saved in the browser and shared by every open tab. */
export interface Usage {
  wordCount: number;
  /** Set once the limit is reached. It stays until the first message after it has passed. */
  pauseEndsAt?: Date;
  /** L2: the message that reached the limit described a position, so it can be confirmed once. */
  canConfirmPosition?: boolean;
}

export const NO_USAGE: Usage = { wordCount: 0 };

/** L3: the count is zero again once a pause has ended. */
export function findUsedWordCount({ wordCount, pauseEndsAt }: Usage, now: Date): number {
  return pauseEndsAt && pauseEndsAt <= now ? 0 : wordCount;
}

/** Gives the end of the pause if this message must wait for it. */
export function findPauseEnd(
  { pauseEndsAt, canConfirmPosition }: Usage,
  now: Date,
  isConfirmation: boolean,
): Date | undefined {
  if (!pauseEndsAt || pauseEndsAt <= now) return undefined;
  return isConfirmation && canConfirmPosition ? undefined : pauseEndsAt;
}

/** The time of the message that reached the limit, until the first message after the pause. */
export function findLimitReachedAt({ pauseEndsAt }: Usage): Date | undefined {
  return pauseEndsAt && new Date(pauseEndsAt.getTime() - PAUSE_MS);
}

/** Call it only once the reply has arrived, so that a failed request uses no words (L7). */
export function addToUsage(savedUsage: Usage, exchange: Exchange): Usage {
  const { question, reply, sentAt, isConfirmation } = exchange;
  const hasPauseEnded = savedUsage.pauseEndsAt !== undefined && savedUsage.pauseEndsAt <= sentAt;
  const usage = hasPauseEnded ? NO_USAGE : savedUsage; // L3
  const wordCount = usage.wordCount + countWords(question ?? "");

  if (usage.pauseEndsAt) {
    const canConfirmPosition = usage.canConfirmPosition && !isConfirmation;
    return { ...usage, wordCount, canConfirmPosition };
  }
  if (wordCount < USAGE_WORD_LIMIT) return { wordCount };
  return {
    wordCount,
    pauseEndsAt: new Date(sentAt.getTime() + PAUSE_MS), // L2
    canConfirmPosition: reply.type === "positionToConfirm",
  };
}
