# Trial: Stockfish in the browser (SCRUM-21)

**Status: works on a computer and on a phone. The project owner approved the phone trial. The app uses it in `src/chess/engine.ts`.**

## Choice

- Engine: `stockfish` 19.0.2, file `stockfish-19-lite-single.js`. It is one-threaded and needs no special server settings.
- Time limit: 1 second for each move, using `go movetime 1000`.
- Licence: GPL v3, the same as Chessmate.

## Results, 27 December 2026

Headless Chrome 161 on a Windows 11 laptop, with the files on the same computer. Two runs.

| Measure                      | Result                               |
| ---------------------------- | ------------------------------------ |
| Download                     | 1.9 MB, or about 1.2 MB zipped       |
| Load, without internet delay | 0.3 to 0.4 seconds                   |
| Mate in one (`Re8#`)         | Found in under 0.1 seconds           |
| A middle-game position       | 1.0 second, 15 to 16 half-moves deep |

## Try it on a phone

1. Connect the phone to the same Wi-Fi as this computer.
2. Run `npm run trial:engine -- --phone`. Windows may ask to allow the connection.
3. Open the address it prints on the phone, and add the results to this file.

If the phone is too slow, try a shorter limit first, such as `go movetime 500`.
