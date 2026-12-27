import { z } from "zod";
import { describeBestMove } from "@/chess/bestMove";
import { describePosition } from "@/chess/describePosition";
import { listMoveFacts } from "@/chess/moveFacts";
import type { Position } from "@/shared/boardData";
import { type ChatReply, chatReplySchema, type ChatRequest } from "@/shared/chatApi";
import { EXPLAIN_MOVE_INSTRUCTIONS } from "./coachInstructions";
import type { AskGemini } from "./geminiClient";
import { cleanText, cleanTitle } from "./replyParts";

const explanationSchema = z.object({
  notation: z.string().describe("The notation of the move you explain, copied from the facts"),
  text: z.string(),
  title: z.string().nullable(),
});

type ExplainMoveRequest = Extract<ChatRequest, { type: "explainMove" }>;

/** M1, M5: the engine has chosen the move, and the AI only says why it is good. */
export async function explainMove(
  askGemini: AskGemini,
  { position, move, needsTitle }: ExplainMoveRequest,
  signal: AbortSignal,
): Promise<ChatReply> {
  const facts = listMoveFacts(position, move);
  const bestMove = describeBestMove(position, move);
  if (!facts || !bestMove) throw new Error("The move is illegal"); // Already checked with the request.

  return askGemini({
    instructions: EXPLAIN_MOVE_INSTRUCTIONS,
    input: { position: describePosition(position), facts },
    answerSchema: explanationSchema,
    toResult: ({ notation, text, title }) => {
      const reason = cleanText(text);
      const named = [notation, ...findNotations(reason)];
      const isOtherNotation = named.some(
        (other) => simplify(other) !== simplify(bestMove.notation),
      );
      const allowedMoves = bestMove.board.moves.map((allowed) => nameMove(position, allowed));
      const isOtherMove = findMovesInWords(reason).some((other) => !allowedMoves.includes(other));
      if (isOtherNotation || isOtherMove) {
        throw new Error("The explanation names a different move");
      }
      return chatReplySchema.parse({
        type: "bestMove",
        text: reason,
        move,
        title: needsTitle ? cleanTitle(title) : undefined,
      });
    },
    signal,
  });
}

/** Finds moves such as "Nf3", "exd5", "a8=Q" and "O-O". A lone "e4" may just be a square. */
function findNotations(text: string): string[] {
  return (
    text.match(
      /\b(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=?[QRBN])?|[a-h][18]=?[QRBN]|[O0]-[O0](?:-[O0])?)\b/g,
    ) ?? []
  );
}

/** Finds moves such as "your rook to d1" and "your rook on e1 to d1", and gives "rook d1". */
function findMovesInWords(text: string): string[] {
  const moves = text.matchAll(
    /\byour (king|queen|rook|bishop|knight|pawn)(?: (?:on|from) [a-h][1-8])? (?:on)?to ([a-h][1-8])\b/gi,
  );
  return [...moves].map(([, piece, square]) => `${piece} ${square}`.toLowerCase());
}

/** Example: "rook e8" */
function nameMove({ pieces }: Position, move: string): string {
  const piece = pieces.find(({ square }) => square === move.slice(0, 2));
  return `${piece?.type} ${move.slice(2, 4)}`;
}

/** Leaves out what does not change the move, such as "+" and "#". */
function simplify(notation: string): string {
  return notation.replace(/[+#=x`\s]/g, "").replaceAll("O", "0");
}
