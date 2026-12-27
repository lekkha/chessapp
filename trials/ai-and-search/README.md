# Trial: Gemini and Tavily (SCRUM-20)

**Status: waiting for API keys.** The script is ready, but it has not run against the live services.

## Run it

1. Create a free Gemini key in Google AI Studio and a free Tavily key. Do not add a payment method.
2. Copy `.env.example` to `.env.local` and add both keys. Git ignores `.env.local`.
3. See which models your account offers: `npm run trial:ai -- --list`
4. Try the ones you want, best first: `npm run trial:ai -- <model> <model>`
5. Put the final names and order in `AI_MODELS` in `src/shared/settings.ts`. Then run `npm run dev` and ask a question, to check the app itself

Each model uses 6 requests. The answers and times are saved in `results.md`.

## Then record here

- The free daily limit that AI Studio shows for each model. Other websites report about 20 requests a day for 3.8 Flash and 500 for each Flash-Lite model.
- The final order: Flash models first, then Flash-Lite. Leave out any model that is not good enough.
- Any instructions that helped, and whether Tavily gave links and dates.
- If Flash-Lite is not good enough, another free option for the project owner to choose, such as Groq.
