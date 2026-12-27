// SCRUM-20: tries the free Gemini models and Tavily, and writes results.md.
// Run it with: npm run trial:ai -- <model> <model>
// Add your keys to .env.local first. Use --list to see the models without asking any questions.
import { readFile, writeFile } from "node:fs/promises";

const GEMINI_URL = process.env.GEMINI_URL ?? "https://generativelanguage.googleapis.com/v1beta";
const TAVILY_URL = process.env.TAVILY_URL ?? "https://api.tavily.com/search";
const PAUSE_MS = Number(process.env.TRIAL_PAUSE_MS ?? 7_000); // Stays under about 10 requests a minute.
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
"position" is in FEN, or null.

`;

const ANSWER_SCHEMA = {
  type: "object",
  properties: {
    type: {
      type: "string",
      enum: [
        "rulesAnswer",
        "ruleNotFound",
        "otherTopic",
        "missingDetails",
        "impossiblePosition",
        "positionToConfirm",
      ],
    },
    text: { type: "string" },
    article: { type: ["string", "null"] },
    position: { type: ["string", "null"] },
  },
  required: ["type", "text", "article", "position"],
  additionalProperties: false,
};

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
    throw new Error(`HTTP ${response.status}: ${body.error?.message ?? "no detail"}`);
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
    // The same address and settings as src/server/geminiAi.ts, so this also proves that they work.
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

async function searchTavily(topic) {
  const { results } = await requestJson(TAVILY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${requireKey("TAVILY_API_KEY")}`,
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
    report.push(`\n**${question}** (${seconds.toFixed(1)} s)\n\n\`\`\`json\n${answer}\n\`\`\``);
    console.log(`${model}: ${question} ${seconds.toFixed(1)} s`);
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
}
const sources = await searchTavily("Why does White move first in chess?").catch((error) => [
  `Failed: ${error.message}`,
]);
report.push("\n## Tavily: why White moves first\n", ...sources);
await writeFile(new URL("results.md", import.meta.url), `${report.join("\n")}\n`);
console.log("\nSaved to trials/ai-and-search/results.md");
