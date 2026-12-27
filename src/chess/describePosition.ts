import { COLOURS, type Piece, PIECE_TYPES, type Position } from "@/shared/boardData";
import { joinWithAnd } from "@/shared/joinWithAnd";
import {
  type CastlingRight,
  findPassingPawn,
  findPossibleCastling,
  findPossibleEnPassant,
} from "./specialMoves";

export const COLOUR_NAMES = { white: "White", black: "Black" } as const;

/** Example: "king g1, rook e1, pawns f2, g2, h2" */
export function listPieces(pieces: Piece[], colour: Piece["colour"]): string {
  return PIECE_TYPES.flatMap((type) => {
    const squares = pieces
      .filter((piece) => piece.colour === colour && piece.type === type)
      .map(({ square }) => square);
    return squares.length === 0
      ? []
      : [`${type}${squares.length > 1 ? "s" : ""} ${squares.join(", ")}`];
  }).join(", ");
}

/** Example: "White on the king’s side" */
export function describeCastlingRight(right: CastlingRight): string {
  const colour = right.startsWith("white") ? COLOUR_NAMES.white : COLOUR_NAMES.black;
  return `${colour} on the ${nameWing(right)}`;
}

/**
 * Says who can and cannot castle, so that the user can correct either (P5). Gives nothing when no
 * king and rook are on their first squares.
 */
export function describeCastling(position: Position): string | undefined {
  const possible = findPossibleCastling(position);
  const sides = COLOURS.flatMap((colour) => {
    const rights = possible.filter((right) => right.startsWith(colour));
    if (rights.length === 0) return [];
    const isAllowed = (right: CastlingRight) => position.castlingRights.includes(right);
    const allowed = rights.filter(isAllowed).map(nameWing);
    const lost = rights.filter((right) => !isAllowed(right)).map(nameWing);
    if (allowed.length === 0) return [`${COLOUR_NAMES[colour]} can’t castle`];
    const exception = lost.length > 0 ? `, but not on the ${lost[0]}` : "";
    return [`${COLOUR_NAMES[colour]} can still castle on the ${joinWithAnd(allowed)}${exception}`];
  });
  return sides.length > 0 ? sides.join(". ") : undefined;
}

function nameWing(right: CastlingRight): string {
  return right.endsWith("Kingside") ? "king’s side" : "queen’s side";
}

/** Gives nothing when no en passant capture is allowed. */
export function describeEnPassant({ enPassantSquare }: Position): string | undefined {
  if (!enPassantSquare) return undefined;
  const colour = enPassantSquare[1] === "6" ? COLOUR_NAMES.black : COLOUR_NAMES.white;
  return `${colour}’s pawn on ${findPassingPawn(enPassantSquare)} has just moved two squares`;
}

interface KnownFacts {
  isCastlingKnown: boolean;
  isEnPassantKnown: boolean;
}

/**
 * The whole position in one line that both the user and the AI can read. It leaves out what is not
 * known, so that nobody mistakes it for "no".
 */
export function describePosition(
  position: Position,
  { isCastlingKnown, isEnPassantKnown }: KnownFacts = {
    isCastlingKnown: true,
    isEnPassantKnown: true,
  },
): string {
  const { pieces, sideToMove } = position;
  const sentences = COLOURS.flatMap((colour) => {
    const list = listPieces(pieces, colour);
    return list ? [`${COLOUR_NAMES[colour]}: ${list}`] : [];
  });
  if (sideToMove) sentences.push(`It’s ${COLOUR_NAMES[sideToMove]}’s turn`);
  const castling = isCastlingKnown && describeCastling(position);
  if (castling) sentences.push(castling);
  if (isEnPassantKnown && findPossibleEnPassant(position).length > 0) {
    sentences.push(describeEnPassant(position) ?? "No pawn has just moved two squares");
  }
  return `${sentences.join(". ")}.`;
}
