import { useEffect, useId, useRef } from "react";
import { WORDING } from "@/shared/wording";
import { Button } from "@/ui/shared/Button";

interface NewChatWarningProps {
  onConfirm: () => void;
  onKeepChat: () => void;
}

/** H3: asks first, because the current chat becomes read-only. */
export function NewChatWarning({ onConfirm, onKeepChat }: NewChatWarningProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  return (
    // Closing it, also with Escape, returns focus to the button that opened it.
    <dialog ref={dialogRef} className="card" aria-labelledby={titleId} onClose={onKeepChat}>
      <h2 id={titleId} className="heading">
        {WORDING.newChatWarningTitle}
      </h2>
      <p>{WORDING.newChatWarning}</p>
      <div className="actions">
        <Button variant="primary" onClick={onConfirm}>
          {WORDING.startNewChat}
        </Button>
        <Button variant="secondary" onClick={() => dialogRef.current?.close()}>
          {WORDING.keepCurrentChat}
        </Button>
      </div>
    </dialog>
  );
}
