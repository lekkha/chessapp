import { readFileSync } from "node:fs";
import { join } from "node:path";

/** R1: the rules that every answer must follow. */
export const CHESS_RULES = readFileSync(join(process.cwd(), "content/chess-rules.md"), "utf8");

const ARTICLE_NUMBERS = new Set(
  [...CHESS_RULES.matchAll(/^- Article ([\d.]+):/gm)].map(([, number]) => number),
);

/**
 * R2: finds the first Article number that is in our rules. The AI may write "Article 3.8.2" or
 * "3.8.2, 3.8.2.1", or name an Article that does not exist.
 */
export function findArticleNumber(aiText: string): string | undefined {
  return aiText.match(/\d+(\.\d+)*/g)?.find((number) => ARTICLE_NUMBERS.has(number));
}
