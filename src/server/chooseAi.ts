import { createGeminiAi } from "./geminiAi";
import type { AiService } from "./services";
import { createTavilySearch } from "./tavilySearch";
import { createTestAi, isTestScenario } from "./testServices";

/**
 * TEST_SCENARIOS=on always uses the test AI, so never set it on Vercel. Otherwise Gemini answers
 * if there is a key. Without one, the test AI answers in development, and every request fails on
 * the live site.
 */
export function chooseAi(requestedScenario: string | null): AiService {
  const {
    GEMINI_API_KEY: apiKey,
    TAVILY_API_KEY: searchKey,
    TEST_SCENARIOS,
    NODE_ENV,
  } = process.env;
  if (TEST_SCENARIOS === "on") {
    return createTestAi(isTestScenario(requestedScenario) ? requestedScenario : undefined);
  }
  if (apiKey) {
    const search = searchKey ? createTavilySearch(searchKey) : undefined;
    return createGeminiAi({ apiKey, search });
  }
  if (NODE_ENV !== "production") return createTestAi();
  return {
    reply: async () => {
      console.error("GEMINI_API_KEY is missing");
      throw new Error("GEMINI_API_KEY is missing");
    },
  };
}
