import type { BoardData, Piece } from "./boardData";
import { describePosition } from "./describePosition";

/** Ready-made boards. SCRUM-11 approved the first four, and every one is tested as real chess. */

/** Reads a short list such as "Ke1 Rh1 e2 f2". No letter means a pawn. */
function pieces(colour: Piece["colour"], list: string): Piece[] {
  const types = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" } as const;
  return list.split(" ").map((item) => ({
    colour,
    type: types[item[0] as keyof typeof types] ?? "pawn",
    square: item.slice(-2),
  }));
}

const plain = {
  moves: [],
  isNotAllowed: false,
  attacks: [],
  highlightedSquares: [],
  checkmateSquare: null,
};

export const STARTING_POSITION_BOARD: BoardData = {
  ...plain,
  position: {
    pieces: [
      ...pieces("white", "Ra1 Nb1 Bc1 Qd1 Ke1 Bf1 Ng1 Rh1 a2 b2 c2 d2 e2 f2 g2 h2"),
      ...pieces("black", "Ra8 Nb8 Bc8 Qd8 Ke8 Bf8 Ng8 Rh8 a7 b7 c7 d7 e7 f7 g7 h7"),
    ],
    sideToMove: "white",
    castlingRights: ["whiteKingside", "whiteQueenside", "blackKingside", "blackQueenside"],
    enPassantSquare: null,
  },
  caption: "Every piece, in the starting position.",
  description: "All 32 pieces in the starting position. White is at the bottom.",
};

export const CASTLING_BOARD: BoardData = {
  ...plain,
  position: {
    pieces: [...pieces("white", "Ke1 Rh1 e2 f2 g2 h2"), ...pieces("black", "Ke8 Rh8 e7 f7 g7 h7")],
    sideToMove: "white",
    castlingRights: ["whiteKingside", "blackKingside"],
    enPassantSquare: null,
  },
  moves: ["e1g1", "h1f1"],
  highlightedSquares: ["g1", "f1"],
  caption: "White castles on the king’s side: king to g1, rook to f1.",
  description:
    "White king on e1 and rook on h1, with pawns on e2, f2, g2 and h2. Black king on e8 and rook on h8, with pawns on e7, f7, g7 and h7. Arrows show the white king moving to g1 and the rook moving to f1.",
};

export const BEST_MOVE_BOARD: BoardData = {
  ...plain,
  position: {
    pieces: [...pieces("white", "Kg1 Re1 f2 g2 h2"), ...pieces("black", "Kg8 Rb2 f7 g7 h7")],
    sideToMove: "white",
    castlingRights: [],
    enPassantSquare: null,
  },
  moves: ["e1e8"],
  highlightedSquares: ["e8"],
  checkmateSquare: "g8",
  caption: "White’s rook moves from e1 to e8. Checkmate.",
  description:
    "White king on g1, rook on e1, pawns on f2, g2 and h2. Black king on g8, rook on b2, pawns on f7, g7 and h7. An arrow shows the white rook moving from e1 to e8, which is checkmate.",
};

export const NOT_ALLOWED_BOARD: BoardData = {
  ...plain,
  position: {
    pieces: [...pieces("white", "Ke1 Rh1 e2 g2 h2"), ...pieces("black", "Kg8 Rf8 g7 h7")],
    sideToMove: "white",
    castlingRights: ["whiteKingside"],
    enPassantSquare: null,
  },
  moves: ["e1g1"],
  isNotAllowed: true,
  attacks: ["f8f1"],
  caption:
    "White can’t castle here. The black rook attacks f1, and the king can’t cross a square under attack.",
  description:
    "Example of a move that is not allowed. White king on e1, rook on h1, pawns on e2, g2 and h2. Black king on g8, rook on f8, pawns on g7 and h7. The black rook attacks f1, so White can’t castle.",
};

const pieceOn = (type: "K" | "Q" | "R" | "B" | "N") => pieces("white", `${type}d4`);

/** A board without a move. Rings show the squares that matter. */
function boardWithRings(
  boardPieces: Piece[],
  highlightedSquares: string[],
  caption: string,
): BoardData {
  const position = {
    pieces: boardPieces,
    sideToMove: null,
    castlingRights: [],
    enPassantSquare: null,
  };
  return {
    ...plain,
    position,
    highlightedSquares,
    caption,
    description: describePosition(position),
  };
}

const ROOK_SQUARES = "d1 d2 d3 d5 d6 d7 d8 a4 b4 c4 e4 f4 g4 h4".split(" ");
const BISHOP_SQUARES = "a1 b2 c3 e5 f6 g7 h8 a7 b6 c5 e3 f2 g1".split(" ");

/** The AI chooses one of these by name, because it often makes mistakes when it draws its own. */
export const RULE_BOARDS = {
  startingPosition: STARTING_POSITION_BOARD,
  castling: CASTLING_BOARD,
  castlingThroughAttack: NOT_ALLOWED_BOARD,
  castlingInCheck: {
    ...plain,
    position: {
      pieces: [...pieces("white", "Ke1 Rh1 f2 g2 h2"), ...pieces("black", "Kg8 Re8 f7 g7 h7")],
      sideToMove: "white",
      castlingRights: ["whiteKingside"],
      enPassantSquare: null,
    },
    moves: ["e1g1"],
    isNotAllowed: true,
    attacks: ["e8e1"],
    caption: "White can’t castle here. The black rook attacks the king, so White is in check.",
    description:
      "Example of a move that is not allowed. White king on e1, rook on h1, pawns on f2, g2 and h2. Black king on g8, rook on e8, pawns on f7, g7 and h7. The black rook gives check, so White can’t castle.",
  },
  enPassant: {
    ...plain,
    position: {
      pieces: [...pieces("white", "e5"), ...pieces("black", "d5")],
      sideToMove: "white",
      castlingRights: [],
      enPassantSquare: "d6",
    },
    moves: ["e5d6"],
    highlightedSquares: ["d6"],
    caption: "Black’s pawn has just moved from d7 to d5. White’s pawn captures it by moving to d6.",
    description:
      "White pawn on e5. Black pawn on d5. An arrow shows the white pawn moving to d6, which captures the black pawn.",
  },
  promotion: {
    ...plain,
    position: {
      pieces: pieces("white", "e7"),
      sideToMove: "white",
      castlingRights: [],
      enPassantSquare: null,
    },
    moves: ["e7e8q"],
    highlightedSquares: ["e8"],
    caption: "White’s pawn reaches the far end on e8 and becomes a queen, rook, bishop or knight.",
    description: "White pawn on e7. An arrow shows it moving to e8, the far end of the board.",
  },
  kingMoves: boardWithRings(
    pieceOn("K"),
    "c3 c4 c5 d3 d5 e3 e4 e5".split(" "),
    "The king can move one square in any direction.",
  ),
  queenMoves: boardWithRings(
    pieceOn("Q"),
    [...ROOK_SQUARES, ...BISHOP_SQUARES],
    "The queen can move any distance in a straight or slanted line.",
  ),
  rookMoves: boardWithRings(
    pieceOn("R"),
    ROOK_SQUARES,
    "The rook can move any distance in a straight line.",
  ),
  bishopMoves: boardWithRings(
    pieceOn("B"),
    BISHOP_SQUARES,
    "The bishop can move any distance on a slant.",
  ),
  knightMoves: boardWithRings(
    pieceOn("N"),
    "b3 b5 c2 c6 e2 e6 f3 f5".split(" "),
    "The knight can jump to any of these squares.",
  ),
  pawnMoves: boardWithRings(
    pieces("white", "e2"),
    ["e3", "e4"],
    "On its first move, the pawn can go to e3 or e4.",
  ),
  pawnCaptures: boardWithRings(
    [...pieces("white", "e4"), ...pieces("black", "d5 e5 f5")],
    ["d5", "f5"],
    "White’s pawn can capture on d5 or f5, but not straight ahead on e5.",
  ),
  check: {
    ...plain,
    position: {
      pieces: [...pieces("white", "Ke1"), ...pieces("black", "Re8")],
      sideToMove: "white",
      castlingRights: [],
      enPassantSquare: null,
    },
    attacks: ["e8e1"],
    caption: "Black’s rook attacks White’s king, so White is in check.",
    description:
      "White king on e1. Black rook on e8. A dashed arrow shows the rook attacking the king.",
  },
  checkmate: BEST_MOVE_BOARD,
  stalemate: boardWithRings(
    [...pieces("white", "Kf7 Qg6"), ...pieces("black", "Kh8")],
    ["g7", "g8", "h7"],
    "It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.",
  ),
} satisfies Record<string, BoardData>;

export type RuleBoardName = keyof typeof RULE_BOARDS;
export const RULE_BOARD_NAMES = Object.keys(RULE_BOARDS) as RuleBoardName[];
