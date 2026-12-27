import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChatRequest } from "@/shared/chatApi";
import { describeError } from "./describeError";
import { sendMessage } from "./sendMessage";

const request: ChatRequest = { type: "message", message: "Hi", context: [], needsTitle: true };
const refusal = (status: number, error: object) => async () => Response.json({ error }, { status });

afterEach(() => vi.unstubAllGlobals());

describe("sendMessage", () => {
  it("gives the checked reply", async () => {
    const reply = { type: "otherTopic", text: "I can only help with chess." };
    vi.stubGlobal("fetch", async () => Response.json(reply));
    expect(await sendMessage(request)).toEqual({ reply });
  });

  it.each<[string, () => Promise<Response>, object]>([
    ["the connection drops", () => Promise.reject(new TypeError("offline")), { code: "noReply" }],
    ["the reply is broken", async () => Response.json({ text: 1 }), { code: "serverError" }],
    ["the reply is not JSON", async () => new Response("<html>"), { code: "serverError" }],
    [
      "an error is not in our format",
      async () => new Response("Bad gateway", { status: 502 }),
      { code: "serverError" },
    ],
    [
      "the firewall refuses",
      async () => new Response("Slow down", { status: 429 }),
      { code: "tooManyMessages" },
    ],
    [
      "the message is too long",
      refusal(413, { code: "messageTooLong" }),
      { code: "messageTooLong" },
    ],
    [
      "the free limit is reached",
      refusal(503, { code: "freeLimitReached", tryAgainAt: "2026-12-28T08:00:00.000Z" }),
      { code: "freeLimitReached", tryAgainAt: new Date("2026-12-28T08:00:00Z") },
    ],
  ])("explains when %s", async (_name, fetchResult, error) => {
    vi.stubGlobal("fetch", fetchResult);
    expect(await sendMessage(request)).toEqual({ error });
  });

  it("stops waiting after 30 seconds", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    vi.stubGlobal("fetch", async (_url: string, options: RequestInit) => {
      options.signal?.throwIfAborted();
    });
    expect(await sendMessage(request)).toEqual({ error: { code: "noReply" } });
    expect(timeout).toHaveBeenCalledWith(30_000);
  });
});

describe("describeError", () => {
  it("says when the free limit ends", () => {
    const tryAgainAt = new Date(2026, 11, 28, 15, 40);
    const { title, advice } = describeError(
      { code: "freeLimitReached", tryAgainAt },
      { type: "message", draft: "" },
    );
    expect(title).toBe("Today’s free limit has been reached");
    expect(advice).toBe("Try again after 28 December at 3:40 pm.");
  });
});
