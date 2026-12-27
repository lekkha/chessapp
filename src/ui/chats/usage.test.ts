// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ChatReply } from "@/shared/chatApi";
import { BEST_MOVE_BOARD } from "@/shared/exampleBoards";
import type { Exchange } from "./chat";
import { addToUsage, findPauseEnd, findUsedWordCount, type Usage } from "./usage";

const sentAt = new Date(2026, 11, 27, 15, 40);
const nextDay = new Date(2026, 11, 28, 15, 40);
const position: ChatReply = {
  type: "positionToConfirm",
  text: "Right?",
  position: BEST_MOVE_BOARD.position,
  isCastlingKnown: true,
  isEnPassantKnown: true,
};
const words = (count: number, changes: Partial<Exchange> = {}): Exchange => ({
  question: "word ".repeat(count),
  reply: { type: "otherTopic", text: "Hi" },
  sentAt,
  isConfirmation: false,
  ...changes,
});

describe("the word count", () => {
  it("does not pause below the limit", () => {
    expect(addToUsage({ wordCount: 19_998 }, words(1))).toEqual({ wordCount: 19_999 });
  });

  it.each([
    ["reaches", 19_990, 10],
    ["crosses", 19_990, 20],
  ])("pauses for 24 hours from sending when a message %s the limit", (_name, used, count) => {
    expect(addToUsage({ wordCount: used }, words(count))).toEqual({
      wordCount: used + count,
      pauseEndsAt: nextDay,
      canConfirmPosition: false,
    });
  });

  it("starts from zero after the pause", () => {
    const paused: Usage = { wordCount: 20_010, pauseEndsAt: sentAt };
    expect(findPauseEnd(paused, sentAt, false)).toBeUndefined();
    expect(findUsedWordCount(paused, sentAt)).toBe(0);
    expect(addToUsage(paused, words(3))).toEqual({ wordCount: 3 });
  });
});

describe("a pause", () => {
  it("stops messages, but lets one position be confirmed", () => {
    const paused = addToUsage({ wordCount: 19_990 }, words(20, { reply: position }));
    const later = new Date(2026, 11, 27, 16);
    expect(findPauseEnd(paused, later, false)).toEqual(nextDay);
    expect(findPauseEnd(paused, later, true)).toBeUndefined();

    const confirmation = words(0, { question: undefined, sentAt: later, isConfirmation: true });
    const afterwards = addToUsage(paused, confirmation);
    expect(afterwards.pauseEndsAt).toEqual(nextDay);
    expect(findPauseEnd(afterwards, later, true)).toEqual(nextDay);
  });

  it("does not let an earlier position be confirmed", () => {
    const paused = addToUsage({ wordCount: 19_990 }, words(20));
    expect(findPauseEnd(paused, sentAt, true)).toEqual(nextDay);
  });
});
