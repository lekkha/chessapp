import { z } from "zod";

/**
 * What a board shows. This is only the format. src/chess/checkBoardData.ts checks that it
 * makes sense as chess, and it must run before a board is drawn (B3, B4).
 */

const square = z.string().regex(/^[a-h][1-8]$/);

/** A move such as "e1e8", or "a7a8q" for a promotion to a queen. */
export const moveSchema = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/);

export const COLOURS = ["white", "black"] as const;
export const PIECE_TYPES = ["king", "queen", "rook", "bishop", "knight", "pawn"] as const;

const pieceSchema = z.strictObject({
  colour: z.enum(COLOURS),
  type: z.enum(PIECE_TYPES),
  square,
});
export type Piece = z.infer<typeof pieceSchema>;

export const CASTLING_RIGHTS = [
  "whiteKingside",
  "whiteQueenside",
  "blackKingside",
  "blackQueenside",
] as const;

export const positionSchema = z.strictObject({
  pieces: z.array(pieceSchema).min(1).max(64),
  /** null when it is not known. That is allowed in a rules question (P6). */
  sideToMove: z.enum(COLOURS).nullable(),
  castlingRights: z.array(z.enum(CASTLING_RIGHTS)),
  /** The square a pawn has just passed over by moving two squares. */
  enPassantSquare: square.nullable(),
});
export type Position = z.infer<typeof positionSchema>;

export const boardDataSchema = z.strictObject({
  position: positionSchema,
  /** Drawn as arrows, in order. Castling may use two: the king's move, then the rook's. */
  moves: z.array(moveSchema).max(4),
  /** Marks a deliberate example of an illegal move. */
  isNotAllowed: z.boolean(),
  /** Drawn as dashed arrows, such as "f8f1". */
  attacks: z.array(z.string().regex(/^[a-h][1-8][a-h][1-8]$/)).max(4),
  highlightedSquares: z.array(square),
  /** The square of the king that is checkmated after the moves. */
  checkmateSquare: square.nullable(),
  caption: z.string().min(1),
  /** Read by screen readers (B5). */
  description: z.string().min(1),
});
export type BoardData = z.infer<typeof boardDataSchema>;
