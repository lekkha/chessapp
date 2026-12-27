// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatRequest } from "@/shared/chatApi";
import { BEST_MOVE_BOARD } from "@/shared/exampleBoards";
import { AI_MODELS } from "@/shared/settings";
import { createGeminiAi } from "./geminiAi";
import { handleChatRequest } from "./handleChatRequest";

const request: ChatRequest = {
  type: "explainMove",
  position: BEST_MOVE_BOARD.position,
  move: "e1e8",
  needsTitle: true,
};
const explanation = {
  notation: "Re8#",
  text: "Your rook attacks the king along the back row.",
  title: "Checkmate with the rook",
};
const answerWith = (answer: object) =>
  Response.json({
    steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] }],
  });

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  for (const method of ["info", "warn"] as const) {
    vi.spyOn(console, method).mockImplementation(() => {});
  }
});
afterEach(() => vi.unstubAllGlobals());

async function send(body: unknown) {
  const response = await handleChatRequest(
    new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify(body) }),
    { ai: createGeminiAi({ apiKey: "key" }) },
  );
  return { status: response.status, body: await response.json() };
}

describe("explaining the engine's move", () => {
  it("gives the reason for that exact move, from facts that the app has checked", async () => {
    fetchMock.mockResolvedValueOnce(answerWith(explanation));
    expect(await send(request)).toEqual({
      status: 200,
      body: {
        type: "bestMove",
        text: explanation.text,
        move: "e1e8",
        title: "Checkmate with the rook",
      },
    });
    const { input } = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(JSON.parse(input).facts).toContain("Its notation is Re8#.");
  });

  it.each([
    ["answers about another move", { ...explanation, notation: "Rd1" }],
    ["suggests another move in the text", { ...explanation, text: "Or play Rxb2 first." }],
    [
      "suggests another move in words",
      { ...explanation, text: "Next, move your rook on e8 to d8." },
    ],
    ["suggests another piece in words", { ...explanation, text: "Bring your king to f1 as well." }],
    ["suggests castling in the text", { ...explanation, text: "Then O-O is safe." }],
  ])("asks the next model when one %s", async (_name, wrong) => {
    fetchMock.mockResolvedValueOnce(answerWith(wrong));
    fetchMock.mockResolvedValueOnce(answerWith(explanation));
    expect((await send(request)).body.text).toBe(explanation.text);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("accepts the same move in words, with or without its sign", async () => {
    const text = "With `Re8`, the king is trapped. Moving your rook to e8 attacks it.";
    fetchMock.mockResolvedValueOnce(answerWith({ ...explanation, notation: "Re8", text }));
    expect((await send(request)).body.text).toBe(text);
  });

  it("gives the server error when every model names a different move", async () => {
    fetchMock.mockImplementation(async () => answerWith({ ...explanation, notation: "Rd1" }));
    expect((await send(request)).body).toEqual({ error: { code: "serverError" } });
    expect(fetchMock).toHaveBeenCalledTimes(AI_MODELS.length);
  });

  it("refuses an illegal move without asking the AI", async () => {
    expect((await send({ ...request, move: "e1f2" })).body).toEqual({
      error: { code: "invalidRequest" },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
