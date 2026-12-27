import { type Ref, useMemo } from "react";
import { checkBoardData } from "@/chess/checkBoardData";
import { describePosition } from "@/chess/describePosition";
import type { ChatReply } from "@/shared/chatApi";
import { formatFullDate } from "@/shared/formatDate";
import { RULES_EDITION } from "@/shared/rulesEdition";
import { WORDING } from "@/shared/wording";
import { Board } from "@/ui/board/Board";
import { Icon } from "@/ui/shared/Icon";
import { CoachLabel } from "@/ui/shared/Logo";
import { AnswerText, toPlainText } from "./AnswerText";
import { BestMoveAnswer, describeSavedMove } from "./BestMoveAnswer";
import { type PositionActions, PositionCheck } from "./PositionCheck";
import { WebSources } from "./WebSources";

interface CoachMessageProps {
  reply: ChatReply;
  /** For a position: the user has confirmed it. */
  isConfirmed?: boolean;
  /** For the newest position, while the user can still confirm or change it. */
  positionActions?: PositionActions;
  ref?: Ref<HTMLElement>;
}

export function CoachMessage({
  reply,
  isConfirmed = false,
  positionActions,
  ref,
}: CoachMessageProps) {
  return (
    <article ref={ref} className="message">
      <CoachLabel />
      {reply.type === "positionToConfirm" && (
        <PositionCheck
          position={reply.position}
          isConfirmed={isConfirmed}
          actions={positionActions}
        />
      )}
      {reply.type === "bestMove" && <BestMoveAnswer reply={reply} />}
      {reply.type !== "positionToConfirm" && reply.type !== "bestMove" && <Answer reply={reply} />}
    </article>
  );
}

function Answer({ reply }: { reply: ChatReply }) {
  const board = reply.type === "rulesAnswer" ? reply.board : undefined;
  const hasBoard = useMemo(() => board !== undefined && checkBoardData(board).isValid, [board]);
  const heading = findHeading(reply);
  return (
    <>
      <div className={hasBoard ? "answer-with-board" : "answer-without-board"}>
        <div className="answer-text">
          {reply.type === "ruleNotFound" && <RuleNotFoundNotice />}
          {heading && (
            <p>
              <strong>{heading}</strong>
            </p>
          )}
          <AnswerText text={reply.text} />
          {reply.type === "rulesAnswer" && reply.article && <ArticleTag {...reply.article} />}
        </div>
        {hasBoard && <Board data={board} />}
      </div>
      {reply.type === "rulesAnswer" && <WebSources sources={reply.sources} />}
    </>
  );
}

function findHeading({ type }: ChatReply): string | undefined {
  if (type === "impossiblePosition") return WORDING.impossiblePosition;
  if (type === "gameOver") return WORDING.gameOver;
  return undefined;
}

/** What a screen reader announces when a reply arrives. */
export function describeReply(reply: ChatReply): string {
  if (reply.type === "positionToConfirm") {
    return `${WORDING.isThisYourPosition} ${describePosition(reply.position)}`;
  }
  const text = toPlainText(reply.text);
  if (reply.type === "bestMove") {
    const bestMove = describeSavedMove(reply);
    if (!bestMove) return text;
    const ending = bestMove.isCheckmate ? ` ${WORDING.checkmateWins}` : "";
    return `${WORDING.bestMove}: ${bestMove.inWords}.${ending} ${WORDING.whyItWorks} ${text}`;
  }
  const heading = reply.type === "ruleNotFound" ? WORDING.ruleNotFound : findHeading(reply);
  return heading ? `${heading}. ${text}` : text;
}

function RuleNotFoundNotice() {
  return (
    <div className="alert">
      <Icon name="alert" />
      <div>
        <strong>{WORDING.ruleNotFound}</strong>
        {WORDING.ruleNotFoundAdvice}
      </div>
    </div>
  );
}

function ArticleTag({ number, inForceFrom }: { number: string; inForceFrom: string }) {
  return (
    <a
      className="article-tag"
      href={RULES_EDITION.handbookUrl}
      target="_blank" // Keeps the chat open.
      rel="noreferrer"
    >
      <Icon name="book" />
      <span>
        <strong>FIDE Laws of Chess, Article {number}</strong>
        <span className="muted">In force from {formatFullDate(inForceFrom)}</span>
        <span className="screen-reader-only">{WORDING.opensInNewTab}</span>
      </span>
    </a>
  );
}
