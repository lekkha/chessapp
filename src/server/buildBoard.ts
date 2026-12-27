import type { BoardData, Piece, Position } from "@/shared/boardData";
import { describePosition } from "@/shared/describePosition";

/** The few things the AI decides about a board of its own. The app works out the rest. */
export interface AiBoard {
  pieces: Piece[];
  /** Such as "e2h5" */
  move: string | null;
  isMoveAllowed: boolean;
  caption: string;
}

/** The browser still checks the result as real chess before it draws it (B3). */
export function buildBoard({ pieces, move, isMoveAllowed, caption }: AiBoard): BoardData {
  const position: Position = {
    pieces,
    sideToMove: null,
    castlingRights: findPossibleCastling(pieces),
    enPassantSquare: null,
  };
  const target = move?.slice(2, 4);
  const moveSentence = move
    ? ` The arrow shows a move from ${move.slice(0, 2)} to ${target}${isMoveAllowed ? "" : ", which is not allowed"}.`
    : "";
  return {
    position,
    moves: move ? [move] : [],
    isNotAllowed: move !== null && !isMoveAllowed,
    attacks: [],
    highlightedSquares: target && isMoveAllowed ? [target] : [],
    checkmateSquare: null,
    caption,
    description: describePosition(position) + moveSentence,
  };
}

/** Lets the check notice a legal castling move that the AI wrongly calls not allowed. */
function findPossibleCastling(pieces: Piece[]): Position["castlingRights"] {
  const has = (colour: Piece["colour"], type: Piece["type"], square: string) =>
    pieces.some(
      (piece) => piece.colour === colour && piece.type === type && piece.square === square,
    );
  const rights: Position["castlingRights"] = [];
  if (has("white", "king", "e1")) {
    if (has("white", "rook", "h1")) rights.push("whiteKingside");
    if (has("white", "rook", "a1")) rights.push("whiteQueenside");
  }
  if (has("black", "king", "e8")) {
    if (has("black", "rook", "h8")) rights.push("blackKingside");
    if (has("black", "rook", "a8")) rights.push("blackQueenside");
  }
  return rights;
}
