# Trial: Gemini and Tavily (SCRUM-20)

**Status: waiting for API keys.** The script is ready, but it has not run against the live services.

## Run it

1. Create a free Gemini key in Google AI Studio and a free Tavily key. Do not add a payment method.
2. Copy `.env.example` to `.env.local` and add both keys. Git ignores `.env.local`.
3. See which models your account offers: `npm run trial:ai -- --list`
4. Try the ones you want, best first: `npm run trial:ai -- <model> <model>`
5. Put the final names and order in `AI_MODELS` in `src/shared/settings.ts`. Then run `npm run dev` and ask a question, to check the app itself

Each model uses 6 requests. The answers and times are added to `results.md`, so earlier runs are kept.

## Then record here

- Every free Gemini text model in AI Studio, with its daily limit. The script lists only the Flash models, which are the ones we plan to use. Other websites report about 20 requests a day for 3.8 Flash and 500 for each Flash-Lite model.
- The error code that Gemini sends when a daily limit is reached, if you see one. It must match `DAILY_LIMIT_CODE` in `src/server/geminiAi.ts`.
- The final order: Flash models first, then Flash-Lite. Leave out any model that is not good enough.
- How many boards passed the app's checks. The castling and en passant answers should each have one.
- Whether the last answer repeats the position correctly. White: king g1, rook e1, pawns f2 g2 h2. Black: king g8, rook b2, pawns f7 g7 h7. White to move. The script does not check this.
- Any instructions that helped, and whether Tavily gave links and dates.
- If Flash-Lite is not good enough, another free option for the project owner to choose, such as Groq.
