// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createTestEngine } from "@/chess/testEngine";
import { createTestSearch } from "./testServices";

describe.each([
  ["search", (scenario?: "fails" | "timesOut") => createTestSearch(scenario).findSources],
  ["engine", (scenario?: "fails" | "timesOut") => createTestEngine(scenario).chooseMove],
])("the test %s", (_name, create) => {
  const never = new AbortController().signal;

  it("can succeed", async () => {
    await expect(create()("text", never)).resolves.toBeTruthy();
  });
  it("can fail", async () => {
    await expect(create("fails")("text", never)).rejects.toThrow("Test failure");
  });
  it("can time out", async () => {
    await expect(create("timesOut")("text", AbortSignal.timeout(5))).rejects.toThrow();
  });
});
