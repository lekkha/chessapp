// @vitest-environment node
import { expect, it, vi } from "vitest";
import { firstSuccess } from "./firstSuccess";

const signal = new AbortController().signal;

it("starts no more attempts once one has succeeded", async () => {
  const slow = (attemptSignal: AbortSignal) =>
    new Promise<string>((_resolve, reject) => {
      attemptSignal.addEventListener("abort", () => reject(new Error("stopped")));
    });
  const last = vi.fn(async () => "last");
  const attempts = [slow, async () => "second", last];
  expect(await firstSuccess({ attempts, headStartMs: 10, signal })).toBe("second");
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(last).not.toHaveBeenCalled();
});

it("gives every failure when all attempts fail", async () => {
  const attempts = [1, 2].map((number) => () => Promise.reject(new Error(`failure ${number}`)));
  const error = await firstSuccess({ attempts, headStartMs: 10, signal }).catch((e: unknown) => e);
  expect((error as AggregateError).errors.map(({ message }) => message)).toEqual([
    "failure 1",
    "failure 2",
  ]);
});
