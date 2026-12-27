import type { BoardData, Position } from "@/shared/boardData";
import { describePieces } from "@/shared/describePieces";
import { COLOUR_NAMES } from "./describePosition";
import { createRulesBoard, type PlayedMove } from "./rulesLibrary";

export interface BestMove {
  /** Example: "Move your rook to e8" */
  inWords: string;
  /** Example: "Re8#" */
  notation: string;
  isCheckmate: boolean;
  board: BoardData;
}

/** M5, B2: the app adds the engine's move to the confirmed position. Gives null if it is illegal. */
export function describeBestMove(position: Position, move: string): BestMove | null {
  const { sideToMove } = position;
  const rulesBoard = createRulesBoard(position);
  const played = sideToMove && rulesBoard.play(move);
  if (!played) return null;

  const { notation, isCheckmate, castlingRookMove } = played;
  const moves = castlingRookMove ? [move, castlingRookMove] : [move];
  return {
    inWords: describeForPlayer(position, move, played),
    notation,
    isCheckmate,
    board: {
      position,
      moves,
      isNotAllowed: false,
      attacks: [],
      highlightedSquares: moves.map(findTarget),
      checkmateSquare: rulesBoard.findCheckmatedKing(),
      caption: writeCaption(COLOUR_NAMES[sideToMove], move, played),
      description: `${describePieces(position.pieces)} ${describeArrows(sideToMove, move, played)}`,
    },
  };
}

const findTarget = (move: string) => move.slice(2, 4);

function nameWing(castlingRookMove: string): string {
  return castlingRookMove.startsWith("h") ? "king’s side" : "queen’s side";
}

function describeForPlayer({ pieces, sideToMove }: Position, move: string, played: PlayedMove) {
  const { pieceType, captured, promotion, castlingRookMove, isEnPassant } = played;
  if (castlingRookMove) return `Castle on the ${nameWing(castlingRookMove)}`;

  const [from, target] = [move.slice(0, 2), findTarget(move)];
  const isOnlyOne =
    pieces.filter(({ colour, type }) => colour === sideToMove && type === pieceType).length === 1;
  const piece = `your ${pieceType}${isOnlyOne ? "" : ` on ${from}`}`;
  const action = captured
    ? `Take the ${captured.type} on ${captured.square} with ${piece}`
    : `Move ${piece} to ${target}`;
  const landing = isEnPassant ? `, landing on ${target}` : "";
  return `${action}${landing}${promotion ? `, then make the pawn a ${promotion}` : ""}`;
}

function writeCaption(side: string, move: string, played: PlayedMove): string {
  const { pieceType, captured, promotion, castlingRookMove, isCheck, isCheckmate } = played;
  const [from, target] = [move.slice(0, 2), findTarget(move)];
  const sentences = castlingRookMove
    ? [
        `${side} castles on the ${nameWing(castlingRookMove)}: king to ${target}, rook to ${findTarget(castlingRookMove)}.`,
      ]
    : [
        `${side}’s ${pieceType} moves from ${from} to ${target}${captured ? ` and takes the ${captured.type} on ${captured.square}` : ""}.`,
      ];
  if (promotion) sentences.push(`It becomes a ${promotion}.`);
  if (isCheckmate) sentences.push("Checkmate.");
  else if (isCheck) sentences.push("Check.");
  return sentences.join(" ");
}

/** B5: for screen readers. */
function describeArrows(side: string, move: string, played: PlayedMove): string {
  const target = findTarget(move);
  if (played.castlingRookMove) {
    return `Arrows show the ${side} king moving to ${target} and the rook moving to ${findTarget(played.castlingRookMove)}.`;
  }
  const ending = played.isCheckmate ? ", which is checkmate" : "";
  return `An arrow shows the ${side} ${played.pieceType} moving from ${move.slice(0, 2)} to ${target}${ending}.`;
}
