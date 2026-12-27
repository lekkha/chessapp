/** M1: the engine runs in the browser and chooses the move. */
export interface ChessEngine {
  /** Takes a FEN position and gives a move such as "e1e8". */
  chooseMove(position: string, signal: AbortSignal): Promise<string>;
}
