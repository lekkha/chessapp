import { type Piece, PIECE_TYPES, type Position } from "./boardData";
import { joinWithAnd } from "./joinWithAnd";

/**
 * Says where every piece is, for screen readers (B5).
 * Example: "White king on g1 and pawns on f2 and g2. Black king on g8. White to move."
 */
export function describePosition({ pieces, sideToMove }: Pick<Position, "pieces" | "sideToMove">) {
  const sentences = [
    describeSide(pieces, "white"),
    describeSide(pieces, "black"),
    sideToMove && `${capitalise(sideToMove)} to move.`,
  ];
  return sentences.filter(Boolean).join(" ");
}

function describeSide(pieces: Piece[], colour: Piece["colour"]): string | null {
  const groups = PIECE_TYPES.flatMap((type) => {
    const squares = pieces
      .filter((piece) => piece.colour === colour && piece.type === type)
      .map(({ square }) => square);
    if (squares.length === 0) return [];
    return [`${type}${squares.length > 1 ? "s" : ""} on ${joinWithAnd(squares)}`];
  });
  return groups.length > 0 ? `${capitalise(colour)} ${joinWithAnd(groups)}.` : null;
}

function capitalise(word: string): string {
  return word[0]!.toUpperCase() + word.slice(1);
}
