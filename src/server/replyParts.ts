import { RULES_EDITION } from "@/shared/rulesEdition";
import { TITLE_CHARACTER_LIMIT } from "@/shared/settings";
import { findArticleNumber } from "./chessRules";

/** Small models sometimes write a line break as "&#10;", which would show as it is. */
export function cleanText(text: string): string {
  return text.replace(/&#(10|xa);/gi, "\n");
}

/** H4: without a usable title, the browser uses the opening words of the question. */
export function cleanTitle(title: string | null): string | undefined {
  const cleaned = title?.trim();
  return cleaned && cleaned.length <= TITLE_CHARACTER_LIMIT ? cleaned : undefined;
}

/** R2: gives nothing if the AI names an Article that is not in our rules. */
export function toArticle(aiText: string | null) {
  const number = findArticleNumber(aiText ?? "");
  return number ? { number, inForceFrom: RULES_EDITION.inForceFrom } : undefined;
}
