import { handleChatRequest } from "@/server/handleChatRequest";
import { createTestAi, isTestScenario } from "@/server/testServices";

export const maxDuration = 35; // Seconds. A little longer than REPLY_TIMEOUT_MS.

export function POST(request: Request): Promise<Response> {
  // SCRUM-26 replaces the test AI. Until then, every live reply is the fixed castling answer.
  return handleChatRequest(request, { ai: createTestAi(requestedScenario(request)) });
}

/** Lets tests choose a reply. It is ignored unless TEST_SCENARIOS is "on". */
function requestedScenario(request: Request) {
  const scenario = request.headers.get("x-test-scenario");
  return process.env.TEST_SCENARIOS === "on" && isTestScenario(scenario) ? scenario : undefined;
}
