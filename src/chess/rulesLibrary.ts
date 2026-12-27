import { Chess, type Move, type Square } from "chess.js";
import { CASTLING_RIGHTS, type Piece, type Position } from "@/shared/boardData";

/** The only file that uses the chess rules library (chess.js). */

const PIECE_LETTERS = { king: "k", queen: "q", rook: "r", bishop: "b", knight: "n", pawn: "p" };
const PIECE_TYPES_BY_LETTER = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
} as const;
const CASTLING_LETTERS = {
  whiteKingside: "K",
  whiteQueenside: "Q",
  blackKingside: "k",
  blackQueenside: "q",
};

/** Writes a position in FEN, the standard one-line format. White is used if the side is unknown. */
export function toFen({ pieces, sideToMove, castlingRights, enPassantSquare }: Position): string {
  const letters = new Map(
    pieces.map(({ colour, type, square }) => {
      const letter = PIECE_LETTERS[type];
      return [square, colour === "white" ? letter.toUpperCase() : letter];
    }),
  );
  const rows = [..."87654321"].map((rank) =>
    [..."abcdefgh"]
      .map((file) => letters.get(file + rank) ?? "1")
      .join("")
      .replace(/1+/g, (emptySquares) => String(emptySquares.length)),
  );
  const castling = CASTLING_RIGHTS.filter((right) => castlingRights.includes(right))
    .map((right) => CASTLING_LETTERS[right])
    .join("");
  const side = sideToMove === "black" ? "b" : "w";
  return `${rows.join("/")} ${side} ${castling || "-"} ${enPassantSquare ?? "-"} 0 1`;
}

export interface PlayedMove {
  pieceType: Piece["type"];
  /** Example: "Re8#". Castling is written "0-0", as in the Laws. */
  notation: string;
  isCheck: boolean;
  isCheckmate: boolean;
  /** In en passant, its square is not the one the pawn moves to. */
  captured?: Pick<Piece, "type" | "square">;
  isEnPassant: boolean;
  promotion?: Piece["type"];
  /** Set when the move is castling. Example: "h1f1" */
  castlingRookMove?: string;
}

/** A position that moves can be played on. It also accepts partial positions, such as no kings. */
export interface RulesBoard {
  /** Gives null, and changes nothing, if the move is illegal. */
  play(move: string): PlayedMove | null;
  isAttackedFrom(from: string, target: string): boolean;
  /** The squares of the pieces of this colour that attack or protect a square. */
  findAttackers(square: string, colour: Piece["colour"]): string[];
  /** The squares of the pieces that the side to move could capture the piece on this square with. */
  findLegalCaptures(square: string): string[];
  listPieces(): Piece[];
  isInCheck(colour: Piece["colour"]): boolean;
  /** Says how the game has already ended, if it has. */
  findEnding(): "checkmate" | "stalemate" | "noCheckmatePossible" | null;
  /** Gives null unless the side to move is checkmated. */
  findCheckmatedKing(): string | null;
}

/** In en passant, the captured pawn is beside the square that the capturing pawn moves to. */
function findCapturedSquare(move: Move): string {
  return move.isEnPassant() ? `${move.to[0]}${move.from[1]}` : move.to;
}

export function createRulesBoard(position: Position): RulesBoard {
  const game = new Chess(toFen(position), { skipValidation: true });

  return {
    play(move) {
      try {
        const played = game.move({
          from: move.slice(0, 2),
          to: move.slice(2, 4),
          promotion: move[4],
        });
        const rank = played.from[1];
        const { captured, promotion } = played;
        let castlingRookMove: string | undefined;
        if (played.isKingsideCastle()) castlingRookMove = `h${rank}f${rank}`;
        if (played.isQueensideCastle()) castlingRookMove = `a${rank}d${rank}`;
        return {
          pieceType: PIECE_TYPES_BY_LETTER[played.piece],
          notation: played.san.replaceAll("O", "0"),
          isCheck: /[+#]$/.test(played.san),
          isCheckmate: played.san.endsWith("#"),
          captured: captured && {
            type: PIECE_TYPES_BY_LETTER[captured],
            square: findCapturedSquare(played),
          },
          isEnPassant: played.isEnPassant(),
          promotion: promotion && PIECE_TYPES_BY_LETTER[promotion],
          castlingRookMove,
        };
      } catch {
        return null; // chess.js throws an error for an illegal move.
      }
    },
    isAttackedFrom(from, target) {
      const colour = game.get(from as Square)?.color;
      return game.attackers(target as Square, colour).includes(from as Square) && !!colour;
    },
    findAttackers: (square, colour) =>
      game.attackers(square as Square, colour === "white" ? "w" : "b"),
    findLegalCaptures: (square) =>
      game
        .moves({ verbose: true })
        .filter((move) => move.captured && findCapturedSquare(move) === square)
        .map(({ from }) => from),
    listPieces: () =>
      game
        .board()
        .flat()
        .filter((piece) => piece !== null)
        .map(({ color, type, square }) => ({
          colour: color === "w" ? "white" : "black",
          type: PIECE_TYPES_BY_LETTER[type],
          square,
        })),
    isInCheck(colour) {
      const [own, opponent] = colour === "white" ? (["w", "b"] as const) : (["b", "w"] as const);
      const kingSquare = game.findPiece({ type: "k", color: own })[0];
      return kingSquare !== undefined && game.isAttacked(kingSquare, opponent);
    },
    findEnding() {
      if (game.isCheckmate()) return "checkmate";
      if (game.isStalemate()) return "stalemate";
      return game.isInsufficientMaterial() ? "noCheckmatePossible" : null;
    },
    findCheckmatedKing() {
      if (!game.isCheckmate()) return null;
      return game.findPiece({ type: "k", color: game.turn() })[0] ?? null;
    },
  };
}
