import type { Piece, Position } from "@/shared/boardData";
import { joinWithAnd } from "@/shared/joinWithAnd";
import { describeBestMove } from "./bestMove";
import { COLOUR_NAMES } from "./describePosition";
import { createRulesBoard, type RulesBoard } from "./rulesLibrary";

/**
 * True statements about a move, for the AI to explain it with. AI models often misread a position,
 * so the rules library works these out. Gives null if the move is illegal.
 */
export function listMoveFacts(position: Position, move: string): string[] | null {
  const { sideToMove } = position;
  const before = createRulesBoard(position);
  const after = createRulesBoard(position);
  const played = after.play(move);
  const bestMove = describeBestMove(position, move);
  if (!played || !bestMove || !sideToMove) return null;

  const opponent = sideToMove === "white" ? "black" : "white";
  const opponentName = COLOUR_NAMES[opponent];
  const [from, target] = [move.slice(0, 2), move.slice(2, 4)];
  const { captured, castlingRookMove, promotion } = played;
  const pieceType = promotion ?? played.pieceType;
  const facts = [
    `The user plays ${COLOUR_NAMES[sideToMove]}. The move is: ${bestMove.inWords}.`,
    `Its notation is ${bestMove.notation}.`,
  ];

  if (castlingRookMove) {
    facts.push(
      `Castling puts the king on ${target} and the rook on ${castlingRookMove.slice(2, 4)} in one move.`,
    );
  }
  if (promotion) facts.push(`The pawn reaches the far end and becomes a ${promotion}.`);

  const attackersBefore = before.findAttackers(from, opponent);
  if (attackersBefore.length > 0 && played.pieceType !== "king") {
    facts.push(
      `Before the move, the ${played.pieceType} on ${from} was attacked by ${nameAll(before, attackersBefore)}.`,
    );
  }
  if (captured) facts.push(`The move captures ${opponentName}’s ${captured.type}.`);

  if (played.isCheckmate) {
    return [...facts, ...explainCheckmate(after, position, sideToMove)];
  }
  if (played.isCheck) facts.push(`The move gives check to ${opponentName}’s king.`);

  // A king can never be captured, so saying so would only confuse.
  if (pieceType !== "king") facts.push(describeDanger(after, pieceType, target, sideToMove));

  const threatened = after
    .listPieces()
    .filter(
      ({ colour, type, square }) =>
        colour === opponent && type !== "king" && after.isAttackedFrom(target, square),
    );
  for (const { type, square } of threatened) {
    const isProtected = after.findAttackers(square, opponent).length > 0;
    facts.push(
      `From ${target}, the ${pieceType} now attacks ${opponentName}’s ${type} on ${square}, which is ${isProtected ? "protected" : "not protected"}.`,
    );
  }
  return facts;
}

/** Says if the opponent could capture the piece that has just moved. */
function describeDanger(
  after: RulesBoard,
  pieceType: Piece["type"],
  square: string,
  colour: Piece["colour"],
): string {
  const opponentName = COLOUR_NAMES[colour === "white" ? "black" : "white"];
  const capturers = after.findLegalCaptures(square);
  if (capturers.length === 0) {
    return `${opponentName} cannot capture the ${pieceType} on ${square} on the next move.`;
  }
  const protectors = after.findAttackers(square, colour);
  const protection =
    protectors.length > 0
      ? `it is protected by ${nameAll(after, protectors)}`
      : "nothing protects it";
  return `${opponentName} could capture the ${pieceType} on ${square} with ${nameAll(after, capturers)}, and ${protection}.`;
}

function explainCheckmate(after: RulesBoard, position: Position, winner: Piece["colour"]) {
  const pieces = after.listPieces();
  const kingSquare = after.findCheckmatedKing()!;
  const checkers = after.findAttackers(kingSquare, winner);
  // Without the king, an attack also reaches the squares behind it, where it could not hide.
  const withoutKing = createRulesBoard({
    ...position,
    pieces: pieces.filter(({ square }) => square !== kingSquare),
    castlingRights: [],
    enPassantSquare: null,
  });
  const loser = COLOUR_NAMES[winner === "white" ? "black" : "white"];
  return [
    `This is checkmate. ${loser}’s king on ${kingSquare} is attacked by ${nameAll(after, checkers)}.`,
    `${loser} cannot capture the attacker or block the attack.`,
    ...findNeighbours(kingSquare).map((square) => {
      const piece = pieces.find((other) => other.square === square);
      if (piece && piece.colour !== winner) {
        return `The king cannot go to ${square}: its own ${piece.type} is there.`;
      }
      const guards = nameAll(after, withoutKing.findAttackers(square, winner));
      return `The king cannot go to ${square}: it is covered by ${guards}.`;
    }),
  ];
}

function findNeighbours(square: string): string[] {
  const [file, rank] = ["abcdefgh".indexOf(square[0]!), Number(square[1])];
  return [-1, 0, 1]
    .flatMap((fileStep) => [-1, 0, 1].map((rankStep) => [file + fileStep, rank + rankStep]))
    .filter(([f, r]) => f! >= 0 && f! < 8 && r! >= 1 && r! <= 8 && !(f === file && r === rank))
    .map(([f, r]) => `${"abcdefgh"[f!]}${r}`);
}

/** Example: "the rook on e1 and the pawn on d4" */
function nameAll(board: RulesBoard, squares: string[]): string {
  const pieces = board.listPieces().filter(({ square }) => squares.includes(square));
  return joinWithAnd(pieces.map(({ type, square }) => `the ${type} on ${square}`));
}
