/** M1: the engine runs in the browser and chooses the move. */
export interface ChessEngine {
  /** Takes a FEN position and gives a move such as "e1e8". */
  chooseMove(position: string, signal: AbortSignal): Promise<string>;
}

/** Used until SCRUM-30 adds Stockfish. The app then says that advice is unavailable (M6). */
export const unavailableEngine: ChessEngine = {
  chooseMove: () => Promise.reject(new Error("SCRUM-30 adds the engine")),
};
