// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import testQuestions from "../../content/test-questions.json";
import { BREAKPOINTS } from "./breakpoints";
import { countWords } from "./countWords";
import { formatChatDate, formatDateAndTime } from "./formatDate";

describe("countWords", () => {
  it.each([
    ["", 0],
    ["  \n ", 0],
    ["Nf3", 1],
    ["back-rank", 1],
    ["  Can I\ncastle   now? ", 4],
  ])("counts %j as %i", (text, expected) => {
    expect(countWords(text)).toBe(expected);
  });
});

describe("dates", () => {
  const now = new Date(2026, 11, 28, 0, 5);

  it("writes the date and time in full", () => {
    expect(formatDateAndTime(new Date(2026, 11, 28, 15, 40))).toBe("28 December at 3:40 pm");
  });

  it.each([
    [new Date(2026, 11, 28, 0, 1), "Today"],
    [new Date(2026, 11, 27, 23, 59), "Yesterday"],
    [new Date(2026, 11, 26, 23, 59), "26 Dec"],
  ])("describes %s by calendar day", (date, expected) => {
    expect(formatChatDate(date, now)).toBe(expected);
  });
});

describe("breakpoints", () => {
  it("match the media queries in the styles", () => {
    const styles = ["styles.css", "tokens.css"]
      .map((name) => readFileSync(new URL(`../app/${name}`, import.meta.url), "utf8"))
      .join("");
    const breakpointsPx: number[] = Object.values(BREAKPOINTS);
    const queries = [...styles.matchAll(/\((min|max)-width: ([\d.]+)em\)/g)];
    expect(queries.length).toBeGreaterThan(0);
    for (const [query, kind, widthEm] of queries) {
      const startsAtPx = Math.round((Number(widthEm) + (kind === "max" ? 0.01 : 0)) * 16);
      expect(breakpointsPx, query).toContain(startsAtPx);
    }
  });
});

describe("chess rules", () => {
  const rules = readFileSync(new URL("../../content/chess-rules.md", import.meta.url), "utf8");
  const articles = [...rules.matchAll(/^- Article ([\d.]+): /gm)].map(([, number]) => number);

  it("gives every rule its own Article number", () => {
    const ruleCount = rules.split("\n").filter((line) => line.startsWith("- ")).length;
    expect(articles).toHaveLength(ruleCount);
    expect(new Set(articles).size).toBe(articles.length);
  });

  it("covers the 20 test questions", () => {
    expect(testQuestions).toHaveLength(20);
    for (const { question, articles: needed } of testQuestions) {
      expect(articles, question).toEqual(expect.arrayContaining(needed));
    }
  });
});
