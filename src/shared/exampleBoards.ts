import type { BoardData, Piece } from "./boardData";

/** The approved example boards. Tests, test replies and the component page use them. */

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
