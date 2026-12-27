// SCRUM-21: serves the engine trial page. Run it with: npm run trial:engine
// Add --phone to open it from a phone on the same Wi-Fi.
import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";

const PORT = 4180;
const ENGINE_FOLDER = new URL("../../node_modules/stockfish/bin/", import.meta.url);
const FILES = {
  "/": [new URL("index.html", import.meta.url), "text/html"],
  "/stockfish-19-lite-single.js": [
    new URL("stockfish-19-lite-single.js", ENGINE_FOLDER),
    "text/javascript",
  ],
  "/stockfish-19-lite-single.wasm": [
    new URL("stockfish-19-lite-single.wasm", ENGINE_FOLDER),
    "application/wasm",
  ],
};

const isForPhone = process.argv.includes("--phone");
createServer((request, response) => {
  const file = FILES[new URL(request.url, "http://localhost").pathname];
  if (!file) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": file[1] });
  createReadStream(file[0]).pipe(response);
}).listen(PORT, isForPhone ? "0.0.0.0" : "127.0.0.1", () => {
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address);
  const hosts = isForPhone ? addresses : ["localhost"];
  hosts.forEach((host) => console.log(`Open http://${host}:${PORT}`));
});
