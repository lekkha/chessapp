import { countWords } from "@/shared/countWords";
import { formatDateAndTime } from "@/shared/formatDate";
import { formatNumber } from "@/shared/formatNumber";
import { MESSAGE_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import type { MessageError } from "./sendMessage";
import type { VoiceProblem } from "./useVoiceInput";

interface ErrorDescription {
  title: string;
  advice: string;
  /** Shows "Try again" on the button that sends. */
  canRetry: boolean;
}

/** What the user was sending. A confirmed position has no message. */
export type FailedItem =
  { type: "message"; draft: string } | { type: "position"; isPaused: boolean };

export function describeError(
  { code, tryAgainAt }: MessageError,
  failedItem: FailedItem,
): ErrorDescription {
  const isMessage = failedItem.type === "message";
  switch (code) {
    case "emptyMessage":
      return {
        title: "Enter a chess question",
        advice: "Try asking how a piece moves or when a game ends.",
        canRetry: false,
      };
    case "messageTooLong": {
      // Only a message can be too long, so a position never shows the 0.
      const wordCount = isMessage ? countWords(failedItem.draft) : 0;
      return {
        title: "Your message is too long",
        advice: `It has ${formatNumber(wordCount)} words. Shorten it to ${formatNumber(MESSAGE_WORD_LIMIT)} or fewer.`,
        canRetry: false,
      };
    }
    case "noReply":
      return {
        title: "We couldn’t get a reply",
        advice: "Check your connection and try again.",
        canRetry: true,
      };
    case "notAnswered":
      return {
        title: "Your question wasn’t answered",
        advice: "The answer hadn’t arrived when this page opened. Your question is still here.",
        canRetry: true,
      };
    case "tooManyMessages":
      return {
        title: "Too many messages at once",
        advice: `Your ${failedItem.type} is still here. Wait a moment, then try again.`,
        canRetry: true,
      };
    case "freeLimitReached":
      return {
        title: "Today’s free limit has been reached",
        advice: tryAgainAt
          ? `Try again after ${formatDateAndTime(tryAgainAt)}.`
          : "Try again tomorrow.",
        canRetry: true,
      };
    case "noBestMove":
      return {
        title: "Best-move advice isn’t available right now",
        advice:
          !isMessage && failedItem.isPaused
            ? "I won’t guess a move for you. Try again."
            : "I won’t guess a move for you. Try again, or ask me about a rule.",
        canRetry: true,
      };
    case "countryNotServed":
      return { title: WORDING.notInCountry, advice: WORDING.notInCountryReason, canRetry: false };
    case "invalidRequest":
    case "serverError":
      return {
        title: "Something went wrong on our side",
        advice: `Your ${failedItem.type} is still here and didn’t use any words.`,
        canRetry: true,
      };
  }
}

export const VOICE_PROBLEMS: Record<VoiceProblem, { title: string; advice: string }> = {
  microphoneOff: {
    title: "Microphone access is off",
    advice: "Allow it in your browser settings, or type your question.",
  },
  nothingHeard: {
    title: "I didn’t hear anything",
    advice: "Try again, or type your question.",
  },
  voiceInputFailed: {
    title: "Voice input isn’t working right now",
    advice: "Try again later, or type your question.",
  },
};
