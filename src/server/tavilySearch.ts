import { z } from "zod";
import type { Source } from "@/shared/chatApi";
import { RULES_EDITION } from "@/shared/rulesEdition";
import {
  SEARCH_TOPIC_CHARACTER_LIMIT,
  WEB_PAGE_CHARACTER_LIMIT,
  WEB_PAGE_LIMIT,
} from "@/shared/settings";
import type { SearchService } from "./services";

const TAVILY_URL = "https://api.tavily.com/search";

const tavilyResponseSchema = z.object({
  results: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      content: z.string(),
      published_date: z.string().nullish(),
    }),
  ),
});

/** Uses basic searches, because the free plan gives 1,000 of them a month. */
export function createTavilySearch(apiKey: string): SearchService {
  return {
    async findPages(topic, signal) {
      const response = await fetch(TAVILY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          query: topic,
          search_depth: "basic",
          max_results: WEB_PAGE_LIMIT,
          include_published_date: true,
        }),
        signal,
      });
      if (!response.ok) throw new Error(`Tavily request failed with status ${response.status}`);

      const { results } = tavilyResponseSchema.parse(await response.json());
      return results
        .filter(({ url, content }) => /^https?:\/\//i.test(url) && content.trim() !== "")
        .map(({ title, url, content, published_date }) => ({
          source: createSource(title.trim() || url, url, published_date ?? null),
          content: content.slice(0, WEB_PAGE_CHARACTER_LIMIT),
        }));
    },
  };
}

/** R6: the only place that decides whether a source may be out of date. */
export function createSource(title: string, url: string, publishedDate: string | null): Source {
  const publishedOn = toIsoDate(publishedDate);
  const mayBeOutOfDate = publishedOn === null || publishedOn < RULES_EDITION.inForceFrom;
  return { title, url, publishedOn, mayBeOutOfDate };
}

/** Tavily sends dates such as "Sun, 01 Feb 2026 00:50:54 GMT". */
function toIsoDate(text: string | null): string | null {
  const date = new Date(text ?? "");
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

/**
 * R3: the AI is told to leave out personal details. This also stops a topic that is the user's own
 * message, or that has an email address, link or long number.
 */
export function isSafeSearchTopic(topic: string, userMessage: string): boolean {
  const simplify = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim();
  if (simplify(topic) === simplify(userMessage)) return false;
  return topic.length <= SEARCH_TOPIC_CHARACTER_LIMIT && !/@|https?:|www\.|\d{5,}/i.test(topic);
}
