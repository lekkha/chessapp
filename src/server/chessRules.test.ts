// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CHESS_RULES, findArticleNumber } from "./chessRules";
import { COACH_INSTRUCTIONS } from "./coachInstructions";

describe("findArticleNumber", () => {
  it.each([
    ["3.8.2", "3.8.2"],
    ["Article 3.8.2", "3.8.2"],
    ["3.8.2, 3.8.2.1", "3.8.2"],
    ["99.1 or 3.6", "3.6"],
    ["99.1", undefined],
    ["", undefined],
  ])("reads %j as %j", (aiText, expected) => {
    expect(findArticleNumber(aiText)).toBe(expected);
  });
});

describe("COACH_INSTRUCTIONS", () => {
  it("contain every chess rule", () => {
    expect(COACH_INSTRUCTIONS).toContain(CHESS_RULES);
  });
});
