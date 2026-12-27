// SCRUM-20: tries the free Gemini models and Tavily, and adds the answers to results.md.
// Run it with: npm run trial:ai -- <model> <model>
// It still asks for drawn boards, as a record of the trial. The app no longer lets the AI draw them.
// Add your keys to .env.local first. Use --list to see the models without asking any questions.
import { appendFile, readFile } from "node:fs/promises";
import { z } from "zod";
import { boardDataSchema, positionSchema } from "../../src/shared/boardData.ts";
import { importAppCode } from "./importAppCode.mjs";

const { checkBoardData } = await importAppCode("chess/checkBoardData.ts");

const GEMINI_URL = process.env.GEMINI_URL ?? "https://generativelanguage.googleapis.com/v1beta";
const TAVILY_URL = process.env.TAVILY_URL ?? "https://api.tavily.com/search";
const PAUSE_MS = Number(process.env.TRIAL_PAUSE_MS ?? 13_000); // 3.8 Flash allows 5 requests a minute for free.
const REQUEST_TIMEOUT_MS = 30_000;

const QUESTIONS = [
  "How does castling work?",
  "What is en passant?",
  "What is stalemate, and who wins?",
  "My queen is on e2. What is my best move?",
  "How do I cook rice?",
  "White: king g1, rook e1, pawns f2 g2 h2. Black: king g8, rook b2, pawns f7 g7 h7. White to move. What is my best move?",
];

const INSTRUCTIONS = `You are Chessmate, a friendly AI chess coach for beginners. Use plain language.
Answer rules questions only from the rules below, and give the Article number.
Never choose a best move yourself. If a position is incomplete, ask for what is missing.
If it is complete, repeat it and ask the user to confirm it. Politely decline other topics.
Always add a "board" when you explain how a piece moves or a special move, and null for other types.
Its pieces stand where they are before the move. "moves" are arrows such as "e2e4". Castling needs two, the king's move and then the rook's.
"attacks" are arrows for a threat, such as "f8f1". Set "isNotAllowed" only for one deliberately illegal move.
"castlingRights" must include any castling shown. "enPassantSquare" is the square a pawn has just passed
over, or null. "checkmateSquare" is the square of the checkmated king after the moves, or null.
"description" tells a blind reader where every piece is. "position" is null except for "positionToConfirm".

`;

const ANSWER_SCHEMA = z.toJSONSchema(
  z.object({
    type: z.enum([
      "rulesAnswer",
      "ruleNotFound",
      "otherTopic",
      "missingDetails",
      "impossiblePosition",
      "positionToConfirm",
    ]),
    text: z.string(),
    article: z.string().nullable(),
    position: positionSchema.nullable(),
    board: boardDataSchema.nullable(),
  }),
  {
    // Google refused the format as too complex with the list limits, and does not document the text
    // ones. checkBoardData still applies them all to the board. Check "position" by eye.
    override: ({ jsonSchema }) => {
      for (const limit of ["pattern", "minLength", "minItems", "maxItems"])
        delete jsonSchema[limit];
    },
  },
);

function describeBoard(answer) {
  try {
    const { board } = JSON.parse(answer);
    if (!board) return "none";
    const check = checkBoardData(board);
    return check.isValid ? "passes the app's checks" : `fails: ${check.reason}`;
  } catch {
    return "none, because the reply is not JSON";
  }
}

function requireKey(name) {
  const key = process.env[name];
  if (!key) {
    console.error(`${name} is missing. Copy .env.example to .env.local and add your key there.`);
    process.exit(1);
  }
  return key;
}

async function requestJson(url, options) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `HTTP ${response.status} ${body.error?.code ?? "(no code)"}: ${body.error?.message ?? "no detail"}`,
    );
  return body;
}

const geminiHeaders = {
  "Content-Type": "application/json",
  "x-goog-api-key": requireKey("GEMINI_API_KEY"),
};

async function listFlashModels() {
  const { models } = await requestJson(`${GEMINI_URL}/models?pageSize=1000`, {
    headers: geminiHeaders,
  });
  return models
    .filter(({ supportedGenerationMethods }) =>
      supportedGenerationMethods?.includes("generateContent"),
    )
    .map(({ name }) => name.replace("models/", ""))
    .filter((name) => /flash/.test(name) && !/image|audio|tts|live/.test(name))
    .sort((a, b) => a.includes("lite") - b.includes("lite") || b.localeCompare(a)); // Flash-Lite last
}

async function askGemini(model, instructions, question) {
  const startedAt = Date.now();
  try {
    // Uses the same address, revision and options as src/server/geminiAi.ts. The answer format and
    // instructions differ, so also check the app itself (step 5 in the README).
    const { steps } = await requestJson(`${GEMINI_URL}/interactions`, {
      method: "POST",
      headers: { ...geminiHeaders, "Api-Revision": "2026-05-20" },
      body: JSON.stringify({
        model,
        store: false,
        system_instruction: instructions,
        input: question,
        response_format: { type: "text", mime_type: "application/json", schema: ANSWER_SCHEMA },
        generation_config: { thinking_level: "low" },
      }),
    });
    const answer = steps
      ?.filter(({ type }) => type === "model_output")
      .flatMap(({ content }) => content ?? [])
      .map(({ text }) => text ?? "")
      .join("");
    return { seconds: (Date.now() - startedAt) / 1000, answer: answer || "(empty reply)" };
  } catch (error) {
    return { seconds: (Date.now() - startedAt) / 1000, answer: `Failed: ${error.message}` };
  }
}

async function searchTavily(topic, key) {
  const { results } = await requestJson(TAVILY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ query: topic, search_depth: "basic", include_published_date: true }),
  });
  return results.map(
    ({ title, url, published_date }) => `- ${title}: ${url} (${published_date ?? "no date"})`,
  );
}

const availableModels = await listFlashModels();
console.log(`Models found:\n${availableModels.map((name) => `- ${name}`).join("\n")}`);
if (process.argv.includes("--list")) process.exit(0);
const tavilyKey = requireKey("TAVILY_API_KEY"); // Checked before any free requests are used.

const chosenModels = process.argv.slice(2);
if (chosenModels.length === 0) {
  console.error("\nChoose which to try, for example: npm run trial:ai -- model-one model-two");
  process.exit(1);
}

const rules = await readFile(new URL("../../content/chess-rules.md", import.meta.url), "utf8");
const report = [`# AI and search trial, ${new Date().toISOString().slice(0, 10)}`];
for (const model of chosenModels) {
  report.push(`\n## ${model}`);
  for (const question of QUESTIONS) {
    const { seconds, answer } = await askGemini(model, INSTRUCTIONS + rules, question);
    const board = describeBoard(answer);
    report.push(
      `\n**${question}** (${seconds.toFixed(1)} s)\n\nBoard: ${board}\n\n\`\`\`json\n${answer}\n\`\`\``,
    );
    console.log(`${model}: ${question} ${seconds.toFixed(1)} s. Board: ${board}`);
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
}
const sources = await searchTavily("Why does White always go first in chess?", tavilyKey).catch(
  (error) => [`Failed: ${error.message}`],
);
report.push("\n## Tavily: why White moves first\n", ...sources);
await appendFile(new URL("results.md", import.meta.url), `${report.join("\n")}\n\n`);
console.log("\nSaved to trials/ai-and-search/results.md");
