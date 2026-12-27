// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkBoardData } from "@/chess/checkBoardData";
import type { Piece } from "@/shared/boardData";
import { type AiBoard, buildBoard } from "./buildBoard";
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

describe("buildBoard", () => {
  const white = (type: Piece["type"], square: string): Piece => ({ colour: "white", type, square });
  const queenMove: AiBoard = {
    pieces: [white("queen", "e2")],
    move: "e2h5",
    isMoveAllowed: true,
    caption: "The queen can move from e2 to h5.",
  };

  it("draws a legal move", () => {
    const board = buildBoard(queenMove);
    expect(checkBoardData(board).isValid).toBe(true);
    expect(board.description).toBe("White queen on e2. The arrow shows a move from e2 to h5.");
  });

  it("draws a move that is not allowed", () => {
    const pieces = [...queenMove.pieces, white("pawn", "f3")];
    const board = buildBoard({ ...queenMove, pieces, isMoveAllowed: false });
    expect(checkBoardData(board).isValid).toBe(true);
    expect(board).toMatchObject({ isNotAllowed: true, highlightedSquares: [] });
  });

  it.each([
    ["an illegal move as allowed", { ...queenMove, move: "e2f4" }],
    ["a legal move as not allowed", { ...queenMove, isMoveAllowed: false }],
    [
      "legal castling as not allowed",
      {
        ...queenMove,
        pieces: [white("king", "e1"), white("rook", "h1")],
        move: "e1g1",
        isMoveAllowed: false,
      },
    ],
  ])("leaves a mistake for the board check to find: %s", (_name, aiBoard) => {
    expect(checkBoardData(buildBoard(aiBoard)).isValid).toBe(false);
  });
});
