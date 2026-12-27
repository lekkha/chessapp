import type { ChessEngine } from "./engine";

/** Stands in for Stockfish in tests. */
export function createTestEngine(scenario: "finds" | "fails" | "timesOut" = "finds"): ChessEngine {
  return {
    async chooseMove(_position, signal) {
      if (scenario === "fails") throw new Error("Test failure");
      if (scenario === "timesOut") {
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        });
      }
      return "e1e8";
    },
  };
}
