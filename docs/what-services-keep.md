# What each service receives and keeps

Facts for the privacy notice (SCRUM-18), read from the services' own pages on 27 December 2026. Check them again before the notice is published. This is not legal advice.

| Service                       | What it receives                                             | What it may do with it                                                                                                                                   | How long it keeps it             |
| ----------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Chessmate's server            | The message and up to four recent messages                   | Passes them to Google. Our logs hold only a result code, a time and the AI model's name.                                                                 | It does not store messages       |
| Google Gemini, free plan      | The message and up to four recent messages                   | **Google may use messages and answers to improve its products, and people may read them.** Google says it first separates them from the account and key. | Google gives no period           |
| Tavily                        | Only a short chess topic, never the message                  | May use searches to improve its service. If its own index has no answer, it may pass the search to others, such as Google.                               | Tavily gives no fixed period     |
| Vercel, once the site is live | The visitor's request, including IP address and browser type | Its logs show the page address, time, browser type and whatever our server logs. Its page does not list message text.                                    | 1 hour for logs on the free plan |

For a best move, our server and Google receive the confirmed position and the engine's move instead of a message. Stockfish runs in the browser and sends nothing.

## Rules that affect the app

- Google asks people not to send personal or confidential information on the free plan. The Start screen says so.
- Google's API is only for people aged 18 or over. The Start screen says so.
- Apps for people in the EEA, the UK or Switzerland must use Google's paid plan. We block those countries.
- We send Google `store: false`, so it does not save each conversation for later use. Google does not say that this stops it from using messages to improve its products, so the notice must not claim that.

## How we know our logs are clean

`src/server/privateLogs.test.ts` sends a marked phrase through the server when a message is answered, refused or fails. It checks that the phrase is not in our logs or in any address.

## Sources

- Google: [terms](https://aistudio.google.com/docs/terms) (23 March 2026) and [Interactions API](https://aistudio.google.com/docs/interactions)
- Tavily: [privacy policy](https://www.tavily.com/privacy) (24 November 2025) and [terms](https://www.tavily.com/terms) (4 May 2026)
- Vercel: [logs](https://vercel.com/docs/logs/runtime) (15 October 2026) and [privacy notice](https://vercel.com/legal/privacy-notice) (1 June 2026)
