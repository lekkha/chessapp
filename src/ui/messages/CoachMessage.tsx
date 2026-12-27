import { type Ref, useMemo } from "react";
import { checkBoardData } from "@/chess/checkBoardData";
import type { ChatReply } from "@/shared/chatApi";
import { formatFullDate } from "@/shared/formatDate";
import { RULES_EDITION } from "@/shared/rulesEdition";
import { WORDING } from "@/shared/wording";
import { Board } from "@/ui/board/Board";
import { Icon } from "@/ui/shared/Icon";
import { CoachLabel } from "@/ui/shared/Logo";
import { AnswerText } from "./AnswerText";

/** SCRUM-13, 14 and 15 add position checks, best moves and web sources. Until then, only text shows. */
export function CoachMessage({ reply, ref }: { reply: ChatReply; ref?: Ref<HTMLElement> }) {
  const board = reply.type === "rulesAnswer" ? reply.board : undefined;
  const hasBoard = useMemo(() => board !== undefined && checkBoardData(board).isValid, [board]);
  return (
    <article ref={ref} className="message">
      <CoachLabel />
      <div className={hasBoard ? "answer-with-board" : "answer-without-board"}>
        <div className="answer-text">
          {reply.type === "ruleNotFound" && <RuleNotFoundNotice />}
          <AnswerText text={reply.text} />
          {reply.type === "rulesAnswer" && reply.article && <ArticleTag {...reply.article} />}
        </div>
        {hasBoard && <Board data={board} />}
      </div>
    </article>
  );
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
