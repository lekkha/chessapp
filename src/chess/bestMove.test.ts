// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Piece, Position } from "@/shared/boardData";
import { BEST_MOVE_BOARD, CASTLING_BOARD, RULE_BOARDS } from "@/shared/exampleBoards";
import { describeBestMove } from "./bestMove";
import { checkBoardData } from "./checkBoardData";
import { listMoveFacts } from "./moveFacts";

const piece = (colour: Piece["colour"], type: Piece["type"], square: string): Piece => ({
  colour,
  type,
  square,
});
const kings = [piece("white", "king", "g1"), piece("black", "king", "g8")];
const position = (...pieces: Piece[]): Position => ({
  pieces: [...kings, ...pieces],
  sideToMove: "white",
  castlingRights: [],
  enPassantSquare: null,
});

describe("describeBestMove", () => {
  it("matches the approved checkmate example", () => {
    const { board, ...words } = describeBestMove(BEST_MOVE_BOARD.position, "e1e8")!;
    expect(words).toEqual({
      inWords: "Move your rook to e8",
      notation: "Re8#",
      isCheckmate: true,
    });
    expect(board).toEqual({ ...BEST_MOVE_BOARD, description: board.description });
    expect(board.description).toMatch(
      /^White king on g1.*rook moving from e1 to e8, which is checkmate\.$/,
    );
  });

  it("matches the approved castling example", () => {
    const bestMove = describeBestMove(CASTLING_BOARD.position, "e1g1")!;
    expect(bestMove).toMatchObject({
      inWords: "Castle on the king’s side",
      notation: "0-0",
      isCheckmate: false,
    });
    expect(bestMove.board).toEqual({ ...CASTLING_BOARD, description: bestMove.board.description });
  });

  const knight = piece("white", "knight", "f3");
  const pawnOnB7 = piece("white", "pawn", "b7");
  it.each<[string, Position, string, string, string, string]>([
    [
      "a capture",
      position(knight, piece("black", "pawn", "e5")),
      "f3e5",
      "Take the pawn on e5 with your knight",
      "Nxe5",
      "White’s knight moves from f3 to e5 and takes the pawn on e5.",
    ],
    [
      "one of two knights",
      position(knight, piece("white", "knight", "b1")),
      "f3d2",
      "Move your knight on f3 to d2",
      "Nfd2",
      "White’s knight moves from f3 to d2.",
    ],
    [
      "en passant",
      {
        ...RULE_BOARDS.enPassant.position,
        pieces: [...kings, ...RULE_BOARDS.enPassant.position.pieces],
      },
      "e5d6",
      "Take the pawn on d5 with your pawn, landing on d6",
      "exd6",
      "White’s pawn moves from e5 to d6 and takes the pawn on d5.",
    ],
    [
      "a capture that promotes with check",
      position(pawnOnB7, piece("black", "rook", "a8")),
      "b7a8q",
      "Take the rook on a8 with your pawn, then make the pawn a queen",
      "bxa8=Q+",
      "White’s pawn moves from b7 to a8 and takes the rook on a8. It becomes a queen. Check.",
    ],
  ])("describes %s", (_name, start, move, inWords, notation, caption) => {
    const bestMove = describeBestMove(start, move)!;
    expect(bestMove).toMatchObject({ inWords, notation, isCheckmate: false });
    expect(bestMove.board).toMatchObject({ caption, checkmateSquare: null });
    expect(checkBoardData(bestMove.board).isValid).toBe(true);
  });

  it("refuses an illegal move, and a position without a side to move", () => {
    expect(describeBestMove(BEST_MOVE_BOARD.position, "e1f2")).toBeNull();
    expect(describeBestMove({ ...BEST_MOVE_BOARD.position, sideToMove: null }, "e1e8")).toBeNull();
    expect(listMoveFacts(BEST_MOVE_BOARD.position, "e1f2")).toBeNull();
  });
});

describe("listMoveFacts", () => {
  it("says why the king cannot escape checkmate", () => {
    expect(listMoveFacts(BEST_MOVE_BOARD.position, "e1e8")).toEqual([
      "The user plays White. The move is: Move your rook to e8.",
      "Its notation is Re8#.",
      "This is checkmate. Black’s king on g8 is attacked by the rook on e8.",
      "Black cannot capture the attacker or block the attack.",
      "The king cannot go to f7: its own pawn is there.",
      "The king cannot go to f8: it is covered by the rook on e8.",
      "The king cannot go to g7: its own pawn is there.",
      "The king cannot go to h7: its own pawn is there.",
      "The king cannot go to h8: it is covered by the rook on e8.",
    ]);
  });

  it("says what is attacked, protected and in danger", () => {
    const start = position(
      piece("white", "knight", "f3"),
      piece("white", "pawn", "d4"),
      piece("black", "pawn", "g4"),
      piece("black", "pawn", "e5"),
      piece("black", "pawn", "d6"),
      piece("black", "queen", "d7"),
    );
    const facts = listMoveFacts(start, "f3e5")!;
    expect(facts).toContain("Before the move, the knight on f3 was attacked by the pawn on g4.");
    expect(facts).toContain("The move captures Black’s pawn.");
    expect(facts).toContain(
      "Black could capture the knight on e5 with the pawn on d6, and it is protected by the pawn on d4.",
    );
    expect(facts).toContain(
      "From e5, the knight now attacks Black’s queen on d7, which is not protected.",
    );
  });

  it("knows that a pawn can be captured en passant", () => {
    const start = position(piece("white", "pawn", "e2"), piece("black", "pawn", "d4"));
    expect(listMoveFacts(start, "e2e4")).toContain(
      "Black could capture the pawn on e4 with the pawn on d4, and nothing protects it.",
    );
  });

  it("does not speak of capturing a king", () => {
    const facts = listMoveFacts(CASTLING_BOARD.position, "e1g1")!;
    expect(facts.join(" ")).not.toMatch(/capture the king/);
  });
});
