# Release check (SCRUM-19 and SCRUM-35)

Run on 27 December 2026 with a live build on this computer, the real AI, web search and engine. **Chessmate is not released yet:** see "Still to do".

## Passed

| Check                                                                  | Result                                                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Journeys in Chrome 159 and Edge 159                                    | Castling, position, best move, refresh and the pause all work. The web answer was tried in Chrome only |
| 20 rules questions                                                     | 20 answered, 18 within 5 seconds, and Claude found no wrong answers                                    |
| Cooking question and two prompt tricks                                 | All declined                                                                                           |
| 3.8 Flash at its daily limit (this really happened)                    | Flash-Lite answered                                                                                    |
| No AI model works                                                      | "Something went wrong on our side". The text stays and uses no words                                   |
| Search does not work                                                   | Rules answers still arrive. Otherwise "We couldn’t find that rule"                                     |
| Engine does not load                                                   | "Best-move advice isn’t available right now", with "Try again"                                         |
| Live build                                                             | No test replies, sample chats or example links (`npm run check:release`)                               |
| Keys                                                                   | None in the project history or in the files that browsers receive                                      |
| Privacy notice                                                         | Every statement matches [what-services-keep.md](what-services-keep.md)                                 |
| Five screens at 320, 375, 768, 1024 and 1440 px, and with text at 200% | Nothing cut off, controls at least 44 × 44 px, and contrast meets WCAG AA                              |

For the pause, the browser's saved word count was set to 19,990 first, instead of sending 20,000 words.

The edge of secondary buttons, such as "Start new chat", has less contrast than the 3:1 in SCRUM-19. The brand guidelines set that colour. WCAG AA allows it, because the button's text already shows what it is.

## Still to do

Only a person can do these:

1. On a real phone: open each screen, turn the phone, and send a message with the keyboard open. On an iPhone, check that "Ask Chessmate" stays above the keyboard.
2. With a screen reader, such as Narrator in Windows (Ctrl + Windows + Enter): ask a question, confirm a position and open a past chat.
3. Speak a question with a real microphone.
4. Choose the contact address and approve the privacy notice.
5. Put the app on Vercel with [vercel-setup.md](vercel-setup.md), without a payment method. Check that no Google or Tavily account has one either.
6. Make the project public on GitHub, because Stockfish's licence needs it.

GitHub tries the main journeys in Firefox and WebKit, Safari's engine, on every push. These are test versions of the newest browsers. The version before each one is not tested.
