import { COLOURS, type Piece, type Position } from "@/shared/boardData";
import type { ChatReply } from "@/shared/chatApi";
import { joinWithAnd } from "@/shared/joinWithAnd";
import { COLOUR_NAMES, describeCastlingRight, describePosition } from "./describePosition";
import { createRulesBoard } from "./rulesLibrary";
import {
  type CastlingRight,
  findPassingPawn,
  findPossibleCastling,
  findPossibleEnPassant,
} from "./specialMoves";

type PositionReply = Extract<ChatReply, { type: "positionToConfirm" }>;

const opponentOf = (colour: Piece["colour"]) => (colour === "white" ? "black" : "white");

/**
 * M2, M3, M4: the AI only reads the position. Here the app decides whether to ask for more, explain
 * a problem or let the user confirm it. Every other reply stays as it is.
 */
export function reviewReply(reply: ChatReply): ChatReply {
  return reply.type === "positionToConfirm" ? reviewPosition(reply) : reply;
}

function reviewPosition(reply: PositionReply): ChatReply {
  const position = removeImpossibleRights(reply.position);
  // One stated right is enough, because the card says who cannot castle and the user checks it.
  const isCastlingKnown = reply.isCastlingKnown || position.castlingRights.length > 0;
  const isEnPassantKnown = reply.isEnPassantKnown || position.enPassantSquare !== null;
  const positionSoFar = describePosition(position, { isCastlingKnown, isEnPassantKnown });
  const askFor = (text: string): ChatReply => ({ type: "missingDetails", text, positionSoFar });

  const problem = findImpossiblePieces(position);
  if (problem) return { type: "impossiblePosition", text: problem, positionSoFar };

  const missing = findMissingDetails(position);
  if (missing) return askFor(missing);

  const checkProblem = findImpossibleCheck(position);
  if (checkProblem) return { type: "impossiblePosition", text: checkProblem, positionSoFar };

  const passedSquares = findPossibleEnPassant(position);
  if (!isEnPassantKnown && passedSquares.length > 0) return askFor(askEnPassant(passedSquares));

  const ending = explainEnding(position);
  if (ending) return { type: "gameOver", text: ending, positionSoFar };

  const castling = findPossibleCastling(position);
  if (!isCastlingKnown && castling.length > 0) {
    return askFor(askCastling(castling));
  }
  return { ...reply, position, isCastlingKnown: true, isEnPassantKnown: true };
}

/** A right that the pieces rule out cannot affect the best move. */
function removeImpossibleRights(position: Position): Position {
  const possibleCastling = findPossibleCastling(position);
  const possibleEnPassant = findPossibleEnPassant({ ...position, enPassantSquare: null });
  return {
    ...position,
    castlingRights: position.castlingRights.filter((right) => possibleCastling.includes(right)),
    enPassantSquare:
      possibleEnPassant.find((square) => square === position.enPassantSquare) ?? null,
  };
}

function findImpossiblePieces({ pieces }: Position): string | null {
  const squares = pieces.map(({ square }) => square);
  const sharedSquare = squares.find((square, index) => squares.indexOf(square) !== index);
  if (sharedSquare) {
    return `You’ve placed more than one piece on ${sharedSquare}. A square can hold only one piece. Which piece is on ${sharedSquare}?`;
  }

  for (const colour of COLOURS) {
    const squaresOf = (type: Piece["type"]) =>
      pieces
        .filter((piece) => piece.colour === colour && piece.type === type)
        .map(({ square }) => square);
    const kings = squaresOf("king");
    const pawns = squaresOf("pawn");
    const name = COLOUR_NAMES[colour];

    if (kings.length > 1) {
      return `You’ve placed ${kings.length} ${colour} kings, on ${joinWithAnd(kings)}. Each side has exactly one king. Which square is ${name}’s king on?`;
    }
    const strandedPawn = pawns.find((square) => square[1] === "1" || square[1] === "8");
    if (strandedPawn) {
      return `You’ve placed a ${colour} pawn on ${strandedPawn}. Pawns never stand on the first or last row, because they start on the second row and are replaced when they reach the far end. Which square is it on?`;
    }
    if (pawns.length > 8) {
      return `You’ve placed ${pawns.length} ${colour} pawns. Each side starts with eight and can’t get more. Which pawns are on the board?`;
    }
    if (pieces.filter((piece) => piece.colour === colour).length > 16) {
      return `You’ve placed more than 16 ${colour} pieces. Each side starts with 16 and can’t get more. Which pieces are on the board?`;
    }
  }
  return null;
}

function findMissingDetails({ pieces, sideToMove }: Position): string | null {
  const withoutKing = COLOURS.filter(
    (colour) => !pieces.some((piece) => piece.colour === colour && piece.type === "king"),
  );
  const questions: string[] = [];
  if (withoutKing.length === 2) {
    questions.push("Where are both kings and any other pieces?");
  } else if (withoutKing[0]) {
    questions.push(`Which square is ${COLOUR_NAMES[withoutKing[0]]}’s king on?`);
  }
  if (!sideToMove) questions.push("Whose turn is it?");
  if (questions.length === 0) return null;
  return `I need a little more to find a good move. ${questions.join(" ")}`;
}

function findImpossibleCheck(position: Position): string | null {
  const { sideToMove } = position;
  if (!sideToMove) return null;
  const opponent = opponentOf(sideToMove);
  const board = createRulesBoard(position);
  if (!board.isInCheck(opponent)) return null;

  const [mover, waiter] = [COLOUR_NAMES[sideToMove], COLOUR_NAMES[opponent]];
  if (board.isInCheck(sideToMove)) {
    return "Both kings are under attack at the same time. That can’t happen, because you may never leave your own king under attack. Are all the pieces on the right squares?";
  }
  return `It’s ${mover}’s turn, but ${waiter}’s king is already under attack. ${waiter} could not have left it there. Is it really ${mover}’s turn, and are all the pieces on the right squares?`;
}

function askEnPassant(passedSquares: string[]): string {
  const colour = passedSquares[0]![1] === "6" ? COLOUR_NAMES.black : COLOUR_NAMES.white;
  const pawns = passedSquares.map(findPassingPawn);
  const reason =
    "If so, you may be able to capture it with a special pawn move called **en passant**.";
  if (pawns.length === 1) {
    return `Did ${colour}’s pawn on ${pawns[0]} move two squares on the last move? ${reason}`;
  }
  return `Did one of ${colour}’s pawns on ${joinWithAnd(pawns)} move two squares on the last move? If so, which one? You may be able to capture it with a special pawn move called **en passant**.`;
}

function askCastling(rights: CastlingRight[]): string {
  const rule =
    "**Castling** moves the king and a rook together. It is allowed only if neither has moved before.";
  if (rights.length === 1) {
    return `Is castling still allowed for ${describeCastlingRight(rights[0]!)}? ${rule}`;
  }
  const list = rights.map((right) => `- ${describeCastlingRight(right)}`).join("\n");
  return `Who can still castle? ${rule}\n\n${list}\n\nSay “yes” for all of these, “no” for none, or name the ones that are still allowed.`;
}

/** M4: explains why there is no move to find. */
function explainEnding(position: Position): string | null {
  const sideToMove = position.sideToMove!;
  const [mover, winner] = [COLOUR_NAMES[sideToMove], COLOUR_NAMES[opponentOf(sideToMove)]];
  switch (createRulesBoard(position).findEnding()) {
    case "checkmate":
      return `It’s checkmate. ${mover}’s king is under attack and has no legal way to escape, so ${winner} wins.`;
    case "stalemate":
      return `It’s stalemate. It’s ${mover}’s turn, but ${mover} has no legal move and the king is not in check, so the game is a draw.`;
    case "noCheckmatePossible":
      return "It’s a draw, because neither side has the pieces to ever give checkmate.";
    case null:
      return null;
  }
}
