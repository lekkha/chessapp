import { chooseAi } from "@/server/chooseAi";
import { handleChatRequest } from "@/server/handleChatRequest";

export const maxDuration = 35; // Seconds. A little longer than REPLY_TIMEOUT_MS.

export function POST(request: Request): Promise<Response> {
  return handleChatRequest(request, { ai: chooseAi(request.headers.get("x-test-scenario")) });
}
