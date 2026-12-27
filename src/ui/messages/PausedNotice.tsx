import { useEffect, useId, useRef } from "react";
import { formatDateAndTime } from "@/shared/formatDate";
import { formatNumber } from "@/shared/formatNumber";
import { USAGE_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import { Icon } from "@/ui/shared/Icon";

export const PAUSE_TITLE = `You’ve reached your ${formatNumber(USAGE_WORD_LIMIT)}-word limit`;

export function describePauseEnd(pauseEndsAt: Date): string {
  return `You can send messages again on ${formatDateAndTime(pauseEndsAt)}.`;
}

interface PausedNoticeProps {
  pauseEndsAt: Date;
  /** False if the page opened during this pause. Otherwise focus may have been in the message box. */
  startedWhileOpen: boolean;
  unsentDraft: string;
}

/** L6: takes the place of the message box. */
export function PausedNotice({ pauseEndsAt, startedWhileOpen, unsentDraft }: PausedNoticeProps) {
  const draftId = useId();
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The browser gives focus to the body when the element that had it is removed.
    if (startedWhileOpen && document.activeElement === document.body) noticeRef.current?.focus();
  }, [startedWhileOpen]);

  return (
    <>
      {unsentDraft.trim() !== "" && (
        <div className="unsent-draft">
          <label htmlFor={draftId}>{WORDING.unsentMessage}</label>
          <textarea id={draftId} readOnly rows={1} value={unsentDraft} />
        </div>
      )}
      <div ref={noticeRef} className="message-notice" tabIndex={-1}>
        <Icon name="clock" />
        <div>
          <strong>{PAUSE_TITLE}</strong>
          <p>
            {describePauseEnd(pauseEndsAt)} {WORDING.countRestarts}
          </p>
          <p>{WORDING.canStillRead}</p>
        </div>
      </div>
    </>
  );
}
