# Chessmate

A free web app that explains the rules of chess to beginners. It is a hobby project and is still being built.

## Run it

You need Node.js 26 or later.

```
npm install
npm run dev
```

Open http://localhost:3000. The page at `/components` shows every shared component. The live app leaves it out.

## Check it

- `npm run check`: linter, formatting, types, circular imports and unit tests
- `npm run test:browser`: builds the app and tests it in a browser. Run `npx playwright install chromium` once first.
- `npm run check:release`: builds the live app and checks that it contains no test replies or sample chats

GitHub runs the same checks on every change, tries the main journeys in Firefox and WebKit (Safari’s engine) too, and looks for leaked keys. See `.github/workflows/checks.yml`.

Without a Gemini key, `npm run dev` gives a fixed test answer. To get real answers, copy `.env.example` to `.env.local` and add your key.

## Folders

| Folder       | What it holds                                           |
| ------------ | ------------------------------------------------------- |
| `src/app`    | Pages, the server route and styles                      |
| `src/ui`     | The interface. It never imports server code.            |
| `src/chess`  | Chess logic that runs in the browser                    |
| `src/server` | Code that runs only on the server                       |
| `src/shared` | Limits, wording and formats used by both                |
| `content`    | The chess rules in our own words, and test questions    |
| `scripts`    | Copies the chess engine to `public/engine` on install   |
| `trials`     | Small tests of the AI, search and engine. Not app code. |
| `designs`    | The approved designs                                    |

## Licences

Chessmate is free software under the [GNU General Public License v3](LICENSE).

It uses [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) by Nathan Rugg, a browser version of the [Stockfish](https://github.com/official-stockfish/Stockfish) chess engine. Both use the GPL v3. It also uses [chess.js](https://github.com/jhlywa/chess.js) by Jeff Hlywa (BSD 2-Clause).
