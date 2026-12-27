// Copies Stockfish to public/engine, where the browser can load it. Runs after every npm install.
import { copyFileSync, mkdirSync } from "node:fs";

const PACKAGE = new URL("../node_modules/stockfish/", import.meta.url);
const TARGET = new URL("../public/engine/", import.meta.url);

mkdirSync(TARGET, { recursive: true });
for (const [from, to] of [
  ["bin/stockfish-19-lite-single.js", "stockfish-19-lite-single.js"],
  ["bin/stockfish-19-lite-single.wasm", "stockfish-19-lite-single.wasm"], // The script loads it by this name.
  ["Copying.txt", "LICENSE.txt"], // The GPL v3 must travel with the engine.
]) {
  copyFileSync(new URL(from, PACKAGE), new URL(to, TARGET));
}
