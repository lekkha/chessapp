import { countWords } from "@/shared/countWords";
import { formatDateAndTime } from "@/shared/formatDate";
import { formatNumber } from "@/shared/formatNumber";
import { MESSAGE_WORD_LIMIT, USAGE_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import type { MessageError } from "./sendMessage";

interface ErrorDescription {
  title: string;
  advice: string;
  /** Shows "Try again" instead of "Ask Chessmate". */
  canRetry: boolean;
}

export function describeError({ code, tryAgainAt }: MessageError, draft: string): ErrorDescription {
  switch (code) {
    case "emptyMessage":
      return {
        title: "Enter a chess question",
        advice: "Try asking how a piece moves or when a game ends.",
        canRetry: false,
      };
    case "messageTooLong":
      return {
        title: "Your message is too long",
        advice: `It has ${formatNumber(countWords(draft))} words. Shorten it to ${formatNumber(MESSAGE_WORD_LIMIT)} or fewer.`,
        canRetry: false,
      };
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
        advice: "Your message is still here. Wait a moment, then try again.",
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
        advice: "I won’t guess a move for you. Try again, or ask me about a rule.",
        canRetry: true,
      };
    case "paused":
      return {
        title: `You’ve reached your ${formatNumber(USAGE_WORD_LIMIT)}-word limit`,
        advice: tryAgainAt
          ? `You can send messages again on ${formatDateAndTime(tryAgainAt)}.`
          : "You can send messages again tomorrow.",
        canRetry: false,
      };
    case "countryNotServed":
      return { title: WORDING.notInCountry, advice: WORDING.notInCountryReason, canRetry: false };
    case "invalidRequest":
    case "serverError":
      return {
        title: "Something went wrong on our side",
        advice: "Your message is still here and didn’t use any words.",
        canRetry: true,
      };
  }
}
