import { useMemo } from "react";
import { type BestMove, describeBestMove } from "@/chess/bestMove";
import type { ChatReply } from "@/shared/chatApi";
import { WORDING } from "@/shared/wording";
import { Board } from "@/ui/board/Board";
import { Icon } from "@/ui/shared/Icon";
import { AnswerText } from "./AnswerText";

export type BestMoveReply = Extract<ChatReply, { type: "bestMove" }>;

export function describeSavedMove({ position, move }: BestMoveReply): BestMove | null {
  return position ? describeBestMove(position, move) : null;
}

/** M5: one move, a reason and the board. The app writes everything except the reason. */
export function BestMoveAnswer({ reply }: { reply: BestMoveReply }) {
  const bestMove = useMemo(() => describeSavedMove(reply), [reply]);
  if (!bestMove) return <AnswerText text={reply.text} />;

  const { inWords, notation, isCheckmate, board } = bestMove;
  return (
    <div className="answer-with-board">
      <div className="answer-text">
        <span className="tag">{WORDING.bestMove}</span>
        <h2 className="heading">
          {inWords} (<span className="notation">{notation}</span>)
        </h2>
        {isCheckmate && <p>{WORDING.checkmateWins}</p>}
        <AnswerText text={`**${WORDING.whyItWorks}** ${reply.text}`} />
        {isCheckmate && (
          <p>
            The <span className="notation">#</span> sign means checkmate: the king is under attack
            and there is no way out.
          </p>
        )}
      </div>
      <Board data={board} />
      <p className="engine-note small muted">
        <Icon name="chip" />
        {WORDING.engineChoseMove}
      </p>
    </div>
  );
}
