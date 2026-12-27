import { z } from "zod";
import { type ChatReply, chatReplySchema } from "@/shared/chatApi";
import { WEB_COACH_INSTRUCTIONS } from "./coachInstructions";
import type { AskGemini } from "./geminiClient";
import { logSearchFailure } from "./logRequest";
import { cleanText, cleanTitle, toArticle } from "./replyParts";
import type { SearchService } from "./services";
import { isSafeSearchTopic } from "./tavilySearch";

const webAnswerSchema = z.object({
  isAnswered: z.boolean(),
  text: z.string(),
  usedPages: z.array(z.number()).describe("The numbers of the web pages that the answer uses"),
  article: z.string().nullable(),
  title: z.string().nullable(),
});

interface Options {
  askGemini: AskGemini;
  search: SearchService;
  /** Written by the AI, so it is checked before it is sent. */
  topic: string;
  input: { earlierMessages: unknown; newMessage: string };
  needsTitle: boolean;
  signal: AbortSignal;
}

/** R3 to R7: gives nothing if the web has no reliable answer or anything fails. It never throws. */
export async function answerFromWeb({
  askGemini,
  search,
  topic,
  input,
  needsTitle,
  signal,
}: Options): Promise<ChatReply | undefined> {
  if (!isSafeSearchTopic(topic, input.newMessage)) {
    logSearchFailure("unsafe topic");
    return undefined;
  }
  try {
    const pages = await search.findPages(topic, signal);
    if (pages.length === 0) return undefined;

    return await askGemini({
      instructions: WEB_COACH_INSTRUCTIONS,
      input: {
        ...input,
        webPages: pages.map(({ source, content }, index) => ({
          number: index + 1,
          title: source.title,
          publishedOn: source.publishedOn,
          content,
        })),
      },
      answerSchema: webAnswerSchema,
      toResult: ({ isAnswered, text, usedPages, article, title }) => {
        // R5: titles, links and dates come from the search, so the AI cannot make up a source.
        const sources = pages
          .filter((_page, index) => usedPages.includes(index + 1))
          .map(({ source }) => source);
        if (!isAnswered || sources.length === 0) return undefined;
        return chatReplySchema.parse({
          type: "rulesAnswer",
          text: cleanText(text),
          article: toArticle(article),
          sources,
          title: needsTitle ? cleanTitle(title) : undefined,
        });
      },
      signal,
    });
  } catch {
    logSearchFailure(signal.aborted ? "too slow" : "no web answer");
    return undefined;
  }
}
