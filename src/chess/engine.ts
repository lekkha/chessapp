import { ENGINE_MOVE_TIME_MS } from "@/shared/settings";

/** M1: the engine runs in the browser and chooses the move. */
export interface ChessEngine {
  /** Takes a FEN position and gives a move such as "e1e8". */
  chooseMove(position: string, signal: AbortSignal): Promise<string>;
}

/** Put there by scripts/copyEngine.mjs. */
const ENGINE_ADDRESS = "/engine/stockfish-19-lite-single.js";

/**
 * Stockfish runs in a worker, so the page stays responsive. Each move starts a new worker and ends
 * it, so nothing loads before it is needed and a stuck engine cannot affect the next try.
 */
export const stockfishEngine: ChessEngine = {
  async chooseMove(position, signal) {
    signal.throwIfAborted();
    const worker = new Worker(ENGINE_ADDRESS);
    try {
      return await new Promise<string>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        worker.onerror = () => reject(new Error("The engine failed"));
        worker.onmessage = ({ data }) => {
          const line = String(data);
          if (line === "uciok") {
            worker.postMessage(`position fen ${position}`);
            worker.postMessage(`go movetime ${ENGINE_MOVE_TIME_MS}`);
          }
          const move = line.match(/^bestmove (\S+)/)?.[1];
          if (move) resolve(move);
        };
        worker.postMessage("uci");
      });
    } finally {
      worker.terminate();
    }
  },
};
