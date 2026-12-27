// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createGeminiAi } from "./geminiAi";
import { handleChatRequest } from "./handleChatRequest";

/** L5: a marked message must never reach our logs or an address, whatever happens to it. */
const MARK = "purple-giraffe-4417";
const LOG_METHODS = ["log", "info", "warn", "error", "debug"] as const;

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  for (const method of LOG_METHODS) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const geminiReply = (text: string) =>
  Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text }] }] });
const answer = JSON.stringify({
  type: "otherTopic",
  text: MARK,
  title: MARK,
  article: null,
  exampleBoard: null,
  searchTopic: null,
  position: null,
});

it.each([
  ["answered", MARK, async () => geminiReply(answer), 200],
  ["refused as too long", `${MARK} `.repeat(1_001), async () => geminiReply(answer), 413],
  ["given a broken reply", MARK, async () => geminiReply(`{"text":"${MARK}`), 500],
  ["refused by Google", MARK, async () => Response.json({ error: MARK }, { status: 400 }), 500],
  ["cut off by an error", MARK, () => Promise.reject(new Error(MARK)), 500],
])(
  "keeps a message out of logs and addresses when it is %s",
  async (_name, message, gemini, status) => {
    fetchMock.mockImplementation(gemini);
    const httpRequest = new Request("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({
        type: "message",
        message,
        context: [{ author: "user", text: MARK }],
        needsTitle: true,
      }),
    });
    const response = await handleChatRequest(httpRequest, {
      ai: createGeminiAi({ apiKey: "key" }),
    });
    expect(response.status).toBe(status);

    const logs = LOG_METHODS.flatMap((method) => vi.mocked(console[method]).mock.calls);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.flat().map(String).join()).not.toContain(MARK);
    expect(fetchMock.mock.calls.map(([url]) => String(url)).join()).not.toContain(MARK);
  },
);
