import { chooseAi } from "@/server/chooseAi";
import { handleChatRequest } from "@/server/handleChatRequest";

export const maxDuration = 35; // Seconds. A little longer than REPLY_TIMEOUT_MS.

export async function POST(request: Request): Promise<Response> {
  const ai = await chooseAi(request.headers.get("x-test-scenario"));
  return handleChatRequest(request, { ai });
}
