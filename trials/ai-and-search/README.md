# Trial: Gemini and Tavily (SCRUM-20)

**Status: run on 27 December 2026.** Both services work. Still open: how good 3.8 Flash is, because it was too busy to answer.

## What we found

| Model          | Answered                                                                                      | Speed                | Boards that passed |
| -------------- | --------------------------------------------------------------------------------------------- | -------------------- | ------------------ |
| 3.8 Flash      | 0 of 6: too busy or over 5 requests a minute. An earlier run, not saved, also got no answers. | -                    | -                  |
| 3.7 Flash      | 0 of 6: too busy, or over a limit that Google named as 3.8 Flash's. The two may share one.    | -                    | -                  |
| 3.5 Flash      | 3 of 6                                                                                        | 18 to 27 s, too slow | 2 of 2             |
| 3.5 Flash-Lite | 6 of 6, but it refused the full position                                                      | 1 to 3 s             | 1 of 2             |
| 3.1 Flash-Lite | 6 of 6                                                                                        | 1 to 6 s             | 1 of 2             |

- **Order:** 3.8 Flash, 3.1 Flash-Lite, 3.5 Flash-Lite. In a later test with the app's own instructions, 3.1 gave 13 of 16 answers within 5 seconds and 3.5 gave 5. A model can also hang for over 10 seconds, so the app starts the next one beside it after 3 seconds.
- **In the app** (asked separately, not in `results.md`): nine questions were all sorted correctly in 1 to 5 seconds, including a forged coach message and a request for the prompt. Every answer came from Flash-Lite.
- **Format:** Google refused the board format as too complex until we removed the limits on list lengths. Text patterns and lengths were already left out, because Google does not document them.
- **Limits:** 3.8 Flash allows 5 requests a minute and 20 a day. Google sends the code `too_many_requests` for both, and only its message says "per day". `src/server/geminiAi.ts` reads that message.
- **Tavily:** gave ten links about why White moves first, four of them without a date.
- **Good enough?** Flash-Lite is good enough for text and for sorting questions, but not for drawing boards. The project owner therefore decided that boards in rules answers are always ready-made.
- **Instructions that helped:** the app's instructions say that a chess engine chooses the move later. Without that line, 3.5 Flash-Lite refused a full position.

## The 20 test questions in the app (SCRUM-27)

The latest answers are in [twenty-answers.md](twenty-answers.md). Claude read them, so someone who knows chess still needs to check them.

| Run on 27 December 2026         | Answered | Within 5 s | Slowest | Average length |
| ------------------------------- | -------- | ---------- | ------- | -------------- |
| Before the shorter instructions | 20       | 16         | 9.1 s   | 61 words       |
| With the shorter instructions   | 20       | 17         | 8.0 s   | 44 words       |
| End of Sprint 4                 | 20       | 19         | 6.6 s   | 47 words       |
| End of Sprint 6                 | 20       | 18         | 10.2 s  | 48 words       |

- **Accuracy rules go last:** when Sprint 4 added more instructions, answers again mixed up "you may claim a draw" and "the game is a draw". Moving the accuracy rules to the end, after the chess rules, fixed it.
- **Small faults left:** the knight answer says it is the "only" piece that can jump. Two answers write an Article number in the text, and one is longer than 90 words, although the instructions forbid both.
- **Speed:** the target is 80% (16 of 20) within 5 seconds. It depends on how busy Google is.
- **Web search (SCRUM-28):** a question with a made-up name and email sent only "history of chess queen piece strength" to Tavily. The AI ignored orders hidden in a test web page.

## Best-move reasons (SCRUM-30)

Run in the app on 27 December 2026, with moves from Stockfish: five positions, all answered in 2 to 7 seconds. The app works out true facts about the move, such as what it attacks and why the king is trapped, and the AI may use only those. Claude read the reasons and found one loose sentence, about which squares a king could not reach. The instructions now cover it, and that position was asked again.

## Use this in later tickets

- **Boards (SCRUM-27):** the AI only names a ready-made board. It never draws one.
- **Positions (SCRUM-29):** leave length limits and patterns out of the format sent to Google.
- **Article numbers (SCRUM-27):** models also sent "Article 3.8.2" and "3.8.2, 3.8.2.1". Clean the number up, or leave it out and keep the answer.
- **Dates (SCRUM-28):** Tavily sends "Sun, 01 Feb 2026 00:50:54 GMT". The app needs "2026-02-01".

## Run it

1. Create a free Gemini key in Google AI Studio and a free Tavily key. Do not add a payment method.
2. Copy `.env.example` to `.env.local` and add both keys. Git ignores `.env.local`.
3. See which models your account offers: `npm run trial:ai -- --list`
4. Try the ones you want, best first: `npm run trial:ai -- <model> <model>`
5. Put the final names and order in `AI_MODELS` in `src/shared/settings.ts`. Then run `npm run dev` and ask a question, to check the app itself

Each model uses 6 requests. The answers and times are added to `results.md`, so earlier runs are kept.

## Still to record

- The daily limit that AI Studio shows for each model. Other websites report about 20 requests a day for 3.8 Flash and 500 for each Flash-Lite model.
- The daily limits of the two Flash-Lite models, live.
- How good 3.8 Flash's answers are, once it is less busy. If it is often slow, leave it out.

If Flash-Lite turns out not to be good enough, the project owner can choose another free option, such as Groq.
