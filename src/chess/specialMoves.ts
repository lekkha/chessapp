import { CASTLING_RIGHTS, type Position } from "@/shared/boardData";
import { createRulesBoard } from "./rulesLibrary";

export type CastlingRight = (typeof CASTLING_RIGHTS)[number];

/** The castling moves whose king and rook are on their first squares. They may have moved before. */
export function findPossibleCastling({ pieces }: Position): CastlingRight[] {
  const has = (colour: string, type: string, square: string) =>
    pieces.some(
      (piece) => piece.colour === colour && piece.type === type && piece.square === square,
    );
  return CASTLING_RIGHTS.filter((right) => {
    const colour = right.startsWith("white") ? "white" : "black";
    const rank = colour === "white" ? "1" : "8";
    const rookFile = right.endsWith("Kingside") ? "h" : "a";
    return has(colour, "king", `e${rank}`) && has(colour, "rook", rookFile + rank);
  });
}

/**
 * The squares where an en passant capture would be legal if the pawn beside it had just moved two
 * squares. Example: "d6" for a white pawn on e5 and a black pawn on d5.
 */
export function findPossibleEnPassant(position: Position): string[] {
  const { pieces, sideToMove } = position;
  if (!sideToMove) return [];
  const [pawnRank, passedRank, firstRank] = sideToMove === "white" ? "567" : "432";
  const isEmpty = (square: string) => pieces.every((piece) => piece.square !== square);

  return pieces
    .filter(
      ({ colour, type, square }) =>
        type === "pawn" &&
        colour !== sideToMove &&
        square[1] === pawnRank &&
        isEmpty(`${square[0]}${passedRank}`) &&
        isEmpty(`${square[0]}${firstRank}`),
    )
    .map(({ square }) => `${square[0]}${passedRank}`)
    .filter((passedSquare) =>
      pieces.some(({ colour, type, square }) => {
        if (type !== "pawn" || colour !== sideToMove || square[1] !== pawnRank) return false;
        const board = createRulesBoard({ ...position, enPassantSquare: passedSquare });
        return board.play(square + passedSquare) !== null;
      }),
    );
}

/** Example: "d6", which a black pawn passed over, gives "d5". */
export function findPassingPawn(enPassantSquare: string): string {
  return `${enPassantSquare[0]}${enPassantSquare[1] === "6" ? "5" : "4"}`;
}
