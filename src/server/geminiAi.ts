import { z } from "zod";
import { CASTLING_RIGHTS, COLOURS, PIECE_TYPES } from "@/shared/boardData";
import { type ChatReply, chatReplySchema, type ChatRequest } from "@/shared/chatApi";
import { RULE_BOARD_NAMES, RULE_BOARDS } from "@/shared/exampleBoards";
import { WEB_ANSWER_DEADLINE_MS } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import { answerFromWeb } from "./answerFromWeb";
import { COACH_INSTRUCTIONS } from "./coachInstructions";
import { explainMove } from "./explainMove";
import { createGeminiClient, type GeminiOptions } from "./geminiClient";
import { cleanText, cleanTitle, toArticle } from "./replyParts";
import type { AiService, SearchService } from "./services";

/**
 * What the AI fills in. It is one simple object, because Google refuses complex formats and small
 * models follow simple ones more reliably. toChatReply() then applies the strict shared format.
 */
const aiAnswerSchema = z.object({
  type: z.enum([
    "rulesAnswer",
    "ruleNotFound",
    "otherTopic",
    "missingDetails",
    "positionToConfirm",
  ]),
  text: z.string(),
  title: z.string().nullable(),
  article: z.string().nullable(),
  exampleBoard: z.enum(RULE_BOARD_NAMES).nullable(),
  searchTopic: z.string().nullable(),
  position: z
    .object({
      pieces: z.array(
        z.object({
          colour: z.enum(COLOURS),
          type: z.enum(PIECE_TYPES),
          square: z.string().describe("Such as e4"),
        }),
      ),
      sideToMove: z.enum(COLOURS).nullable().describe("null if the user has not said"),
      castlingRights: z.array(z.enum(CASTLING_RIGHTS)).describe("Only rights the user stated"),
      isCastlingKnown: z
        .boolean()
        .describe("true only if the user said whether castling is still allowed"),
      pawnThatJustMovedTwo: z
        .string()
        .nullable()
        .describe("The square it is on now, such as d5, only if the user said so"),
      isLastPawnMoveKnown: z
        .boolean()
        .describe("true only if the user said whether a pawn has just moved two squares"),
    })
    .nullable(),
});
type AiAnswer = z.infer<typeof aiAnswerSchema>;

interface Options extends GeminiOptions {
  /** Without it, the coach says that it could not find the rule. */
  search?: SearchService;
}

export function createGeminiAi({ search, ...geminiOptions }: Options): AiService {
  const askGemini = createGeminiClient(geminiOptions);
  return {
    async reply(request, signal) {
      if (request.type === "explainMove") return explainMove(askGemini, request, signal);

      const webSignal = AbortSignal.any([signal, AbortSignal.timeout(WEB_ANSWER_DEADLINE_MS)]);
      const { reply, searchTopic } = await askGemini({
        instructions: COACH_INSTRUCTIONS,
        input: toInput(request),
        answerSchema: aiAnswerSchema,
        toResult: (answer) => ({
          reply: toChatReply(answer, request.needsTitle),
          searchTopic: answer.type === "ruleNotFound" ? answer.searchTopic : null,
        }),
        signal,
      });
      if (!searchTopic || !search) return reply;

      const webReply = await answerFromWeb({
        askGemini,
        search,
        topic: searchTopic,
        input: toInput(request),
        needsTitle: request.needsTitle,
        signal: webSignal,
      });
      return webReply ?? reply; // R7: the first reply says that the rules do not answer this.
    },
  };
}

function toInput({ context, message }: Extract<ChatRequest, { type: "message" }>) {
  return { earlierMessages: context, newMessage: message };
}

function toChatReply(answer: AiAnswer, needsTitle: boolean): ChatReply {
  const { type } = answer;
  const text = cleanText(answer.text);
  const title = needsTitle ? cleanTitle(answer.title) : undefined;
  switch (type) {
    case "rulesAnswer": {
      const board = answer.exampleBoard ? RULE_BOARDS[answer.exampleBoard] : undefined;
      const article = toArticle(answer.article);
      return chatReplySchema.parse({ type, text, article, sources: [], board, title });
    }
    case "ruleNotFound":
    case "otherTopic":
      return chatReplySchema.parse({ type, text, title });
    case "positionToConfirm":
      return chatReplySchema.parse({
        type,
        text: WORDING.isThisYourPosition, // The app writes the card, so the AI's text is not used.
        ...toPosition(answer.position),
      });
    case "missingDetails":
      return chatReplySchema.parse({ type, text });
  }
}

function toPosition(position: AiAnswer["position"]) {
  if (!position) return {}; // The strict format then refuses the reply, and the next model is asked.
  const { isCastlingKnown, isLastPawnMoveKnown, pawnThatJustMovedTwo, ...rest } = position;
  return {
    position: { ...rest, enPassantSquare: findPassedSquare(pawnThatJustMovedTwo) },
    isCastlingKnown,
    isEnPassantKnown: isLastPawnMoveKnown,
  };
}

/** Example: a pawn now on "d5" passed over "d6". Any other square means there is no such pawn. */
function findPassedSquare(pawnSquare: string | null): string | null {
  const match = pawnSquare?.match(/^([a-h])([45])$/);
  return match ? `${match[1]}${match[2] === "5" ? "6" : "3"}` : null;
}
