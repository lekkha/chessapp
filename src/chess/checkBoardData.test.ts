// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { BoardData, Piece, Position } from "@/shared/boardData";
import {
  BEST_MOVE_BOARD,
  CASTLING_BOARD,
  NOT_ALLOWED_BOARD,
  RULE_BOARDS,
  STARTING_POSITION_BOARD,
} from "@/shared/exampleBoards";
import { checkBoardData } from "./checkBoardData";
import { toFen } from "./rulesLibrary";

const queen: Piece = { colour: "white", type: "queen", square: "e2" };
const partialPosition: Position = {
  pieces: [queen],
  sideToMove: null,
  castlingRights: [],
  enPassantSquare: null,
};
const partialBoard: BoardData = {
  ...BEST_MOVE_BOARD,
  position: partialPosition,
  moves: [],
  highlightedSquares: [],
  checkmateSquare: null,
};
const reasonFor = (data: unknown) => {
  const check = checkBoardData(data);
  return check.isValid ? null : check.reason;
};

describe("ready-made boards", () => {
  it.each(Object.entries(RULE_BOARDS))("%s is real chess", (_name, board) => {
    expect(reasonFor(board)).toBeNull();
  });
});

describe("toFen", () => {
  it.each([
    [STARTING_POSITION_BOARD, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"],
    [CASTLING_BOARD, "4k2r/4pppp/8/8/8/8/4PPPP/4K2R w Kk - 0 1"],
    [BEST_MOVE_BOARD, "6k1/5ppp/8/8/8/8/1r3PPP/4R1K1 w - - 0 1"],
    [NOT_ALLOWED_BOARD, "5rk1/6pp/8/8/8/8/4P1PP/4K2R w K - 0 1"],
  ])("writes the approved example %#", ({ position }, fen) => {
    expect(toFen(position)).toBe(fen);
  });
});

describe("checkBoardData accepts", () => {
  const enPassant: Position = {
    pieces: [
      { colour: "white", type: "pawn", square: "e5" },
      { colour: "black", type: "pawn", square: "d5" },
    ],
    sideToMove: "white",
    castlingRights: [],
    enPassantSquare: "d6",
  };
  it.each<[string, BoardData]>([
    ["the starting position", STARTING_POSITION_BOARD],
    ["castling as two arrows", CASTLING_BOARD],
    ["the best move with checkmate", BEST_MOVE_BOARD],
    ["a marked illegal move", NOT_ALLOWED_BOARD],
    ["a partial position", partialBoard],
    ["a legal move in a partial position", { ...partialBoard, moves: ["e2h5"] }],
    ["moves by both sides", { ...STARTING_POSITION_BOARD, moves: ["e2e4", "e7e5", "g1f3"] }],
    ["en passant", { ...partialBoard, position: enPassant, moves: ["e5d6"] }],
    [
      "promotion",
      {
        ...partialBoard,
        position: { ...partialPosition, pieces: [{ ...queen, type: "pawn", square: "a7" }] },
        moves: ["a7a8n"],
      },
    ],
  ])("%s", (_name, board) => {
    expect(checkBoardData(board)).toEqual({ isValid: true, board });
  });
});

describe("checkBoardData refuses", () => {
  const withPieces = (...pieces: unknown[]) => ({
    ...partialBoard,
    position: { ...partialPosition, pieces },
  });
  it.each<[string, unknown, RegExp]>([
    ["nothing", undefined, /./],
    ["a missing caption", { ...partialBoard, caption: undefined }, /caption/],
    ["an unknown piece", withPieces({ ...queen, type: "wizard" }), /type/],
    ["a square off the board", withPieces({ ...queen, square: "j9" }), /square/],
    ["a highlight off the board", { ...partialBoard, highlightedSquares: ["j9"] }, /highlighted/],
    [
      "two pieces on one square",
      withPieces(queen, { ...queen, type: "rook" }),
      /Two pieces are on e2/,
    ],
    ["an illegal move", { ...BEST_MOVE_BOARD, moves: ["e1f2"], checkmateSquare: null }, /illegal/],
    ["an illegal move in a partial position", { ...partialBoard, moves: ["e2f4"] }, /illegal/],
    ["a move from an empty square", { ...partialBoard, moves: ["a1a2"] }, /illegal/],
    ["two moves in a row by one side", { ...CASTLING_BOARD, moves: ["e2e3", "f2f3"] }, /f2f3/],
    ["the wrong rook move after castling", { ...CASTLING_BOARD, moves: ["e1g1", "h1g1"] }, /h1g1/],
    ["a legal move marked not allowed", { ...BEST_MOVE_BOARD, isNotAllowed: true }, /is legal/],
    ["a false checkmate", { ...BEST_MOVE_BOARD, moves: ["e1e7"] }, /not checkmated/],
    ["the wrong checkmated king", { ...BEST_MOVE_BOARD, checkmateSquare: "g1" }, /not checkmated/],
    ["a false attack", { ...NOT_ALLOWED_BOARD, attacks: ["f8e1"] }, /does not attack/],
    [
      "castling rights without a rook",
      { ...partialBoard, position: { ...partialPosition, castlingRights: ["whiteKingside"] } },
      /first square/,
    ],
    [
      "en passant without a pawn to take",
      { ...partialBoard, position: { ...partialPosition, enPassantSquare: "d6" } },
      /en passant/,
    ],
  ])("%s", (_name, data, reason) => {
    expect(reasonFor(data)).toMatch(reason);
  });
});
