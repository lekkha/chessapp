import { type BoardData, boardDataSchema, type Piece, type Position } from "@/shared/boardData";
import { createRulesBoard, type RulesBoard } from "./rulesLibrary";

export type BoardCheck =
  { isValid: true; board: BoardData } | { isValid: false; /** For developers */ reason: string };

/** B3, B4: checks data from the AI or the app before a board is drawn. */
export function checkBoardData(data: unknown): BoardCheck {
  const parsed = boardDataSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { isValid: false, reason: `${issue?.path.join(".")}: ${issue?.message}` };
  }
  const board = parsed.data;
  const reason = findPositionFault(board.position) ?? findMoveFault(board);
  return reason ? { isValid: false, reason } : { isValid: true, board };
}

/**
 * Finds data that contradicts itself. chess.js does not notice these when a position is partial.
 * SCRUM-29 adds the checks for a full position, such as two white kings.
 */
function findPositionFault(position: Position): string | null {
  const squares = position.pieces.map(({ square }) => square);
  const sharedSquare = squares.find((square, index) => squares.indexOf(square) !== index);
  if (sharedSquare) return `Two pieces are on ${sharedSquare}`;

  const has = (colour: Piece["colour"], type: Piece["type"], square: string) => {
    const piece = findPiece(position, square);
    return piece?.colour === colour && piece.type === type;
  };
  for (const right of position.castlingRights) {
    const colour = right.startsWith("white") ? "white" : "black";
    const rank = colour === "white" ? "1" : "8";
    const rookFile = right.endsWith("Kingside") ? "h" : "a";
    if (!has(colour, "king", `e${rank}`) || !has(colour, "rook", rookFile + rank)) {
      return `${right}: the king or rook is not on its first square`;
    }
  }
  if (position.enPassantSquare) {
    const [file, rank] = position.enPassantSquare;
    const isPassedByBlack = rank === "6" && has("black", "pawn", `${file}5`);
    const isPassedByWhite = rank === "3" && has("white", "pawn", `${file}4`);
    if (!isPassedByBlack && !isPassedByWhite)
      return "No pawn has just passed the en passant square";
  }
  return null;
}

function findMoveFault({ position, moves, attacks, isNotAllowed, checkmateSquare }: BoardData) {
  // P6: without a known side to move, the first piece that moves decides it.
  const firstPiece = findPiece(position, moves[0]?.slice(0, 2) ?? "");
  const sideToMove = position.sideToMove ?? firstPiece?.colour ?? null;
  const rulesBoard = createRulesBoard({ ...position, sideToMove });

  for (const attack of attacks) {
    const [from, target] = [attack.slice(0, 2), attack.slice(2, 4)];
    if (!rulesBoard.isAttackedFrom(from, target)) return `${from} does not attack ${target}`;
  }

  if (isNotAllowed) {
    if (moves.length !== 1 || !firstPiece) return "A not-allowed example needs one move of a piece";
    if (rulesBoard.play(moves[0]!)) return `${moves[0]} is legal but marked as not allowed`;
    return checkmateSquare ? "A not-allowed move cannot give checkmate" : null;
  }

  const illegalMove = playMoves(rulesBoard, moves);
  if (illegalMove) return `${illegalMove} is illegal`;
  if (checkmateSquare && rulesBoard.findCheckmatedKing() !== checkmateSquare) {
    return `The king on ${checkmateSquare} is not checkmated`;
  }
  return null;
}

/** Gives the first illegal move, if any. Castling's two arrows count as one move. */
function playMoves(rulesBoard: RulesBoard, moves: string[]): string | null {
  let castlingRookMove: string | undefined;
  for (const move of moves) {
    if (move === castlingRookMove) {
      castlingRookMove = undefined;
      continue;
    }
    const played = rulesBoard.play(move);
    if (!played) return move;
    castlingRookMove = played.castlingRookMove;
  }
  return null;
}

function findPiece(position: Position, square: string): Piece | undefined {
  return position.pieces.find((piece) => piece.square === square);
}
