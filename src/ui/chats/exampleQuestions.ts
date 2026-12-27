export const EXAMPLE_QUESTIONS = {
  castling: { label: "Ask how castling works", question: "How does castling work?" },
  draw: { label: "Ask when a game is a draw", question: "When is a game a draw?" },
  bestMove: {
    label: "Find my best move",
    question:
      "What’s my best move? White: king g1, rook e1, pawns f2 g2 h2. Black: king g8, rook b2, pawns f7 g7 h7. It’s White’s turn.",
  },
} as const;
