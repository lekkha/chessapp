import { createGeminiAi } from "./geminiAi";
import type { AiService } from "./services";
import { createTavilySearch } from "./tavilySearch";

/**
 * A build with TEST_SCENARIOS=on always uses the test AI, so never set it on Vercel. Otherwise
 * Gemini answers if there is a key. Without one, the test AI answers in development, and every
 * request fails on the live site.
 */
export async function chooseAi(requestedScenario: string | null): Promise<AiService> {
  const { GEMINI_API_KEY: apiKey, TAVILY_API_KEY: searchKey } = process.env;

  // Next.js fills in these two values when it builds, so a live build leaves out the test replies.
  if (process.env.TEST_SCENARIOS === "on") {
    const { createTestAi, isTestScenario } = await import("./testServices");
    return createTestAi(isTestScenario(requestedScenario) ? requestedScenario : undefined);
  }
  if (process.env.NODE_ENV !== "production" && !apiKey) {
    const { createTestAi } = await import("./testServices");
    return createTestAi();
  }

  if (apiKey) {
    const search = searchKey ? createTavilySearch(searchKey) : undefined;
    return createGeminiAi({ apiKey, search });
  }
  return {
    reply: async () => {
      console.error("GEMINI_API_KEY is missing");
      throw new Error("GEMINI_API_KEY is missing");
    },
  };
}
