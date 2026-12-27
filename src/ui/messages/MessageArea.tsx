import { type KeyboardEvent, type Ref, useId } from "react";
import { countWords } from "@/shared/countWords";
import { formatNumber } from "@/shared/formatNumber";
import { MESSAGE_WORD_LIMIT, USAGE_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import { Button } from "@/ui/shared/Button";
import { Icon } from "@/ui/shared/Icon";
import { describeError } from "./describeError";
import type { MessageError } from "./sendMessage";

/** What the message area shows. SCRUM-10 adds listening and SCRUM-17 adds the pause. */
export type MessageAreaState =
  | { name: "ready" }
  | { name: "sending"; isBestMoveRequest: boolean }
  | { name: "failed"; error: MessageError }
  | { name: "readOnly" };

/** The states that show the text box. */
export type MessageFormState = Exclude<MessageAreaState, { name: "readOnly" }>;

interface MessageAreaProps extends Omit<MessageFormProps, "state">, ReadOnlyNoticeProps {
  state: MessageAreaState;
}

export function MessageArea({
  state,
  newChatDisabledReason,
  onStartNewChat,
  ...formProps
}: MessageAreaProps) {
  if (state.name === "readOnly") {
    return <ReadOnlyNotice {...{ newChatDisabledReason, onStartNewChat }} />;
  }
  return <MessageForm {...formProps} state={state} />;
}

interface MessageFormProps {
  state: MessageFormState;
  draft: string;
  placeholder?: string;
  usedWordCount: number;
  onChangeDraft: (draft: string) => void;
  onSend: () => void;
  textBoxRef?: Ref<HTMLTextAreaElement>;
}

function MessageForm({
  state,
  draft,
  placeholder = WORDING.questionPlaceholder,
  usedWordCount,
  onChangeDraft,
  onSend,
  textBoxRef,
}: MessageFormProps) {
  const id = useId();
  const isSending = state.name === "sending";
  const draftWordCount = countWords(draft);
  const isEmpty = draftWordCount === 0;
  const isTooLong = draftWordCount > MESSAGE_WORD_LIMIT;

  const errorToShow: MessageError | undefined = isTooLong
    ? { code: "messageTooLong" }
    : state.name === "failed"
      ? state.error
      : undefined;
  const error = errorToShow && describeError(errorToShow, draft);
  const isDraftInvalid =
    errorToShow?.code === "emptyMessage" || errorToShow?.code === "messageTooLong";

  const sendOnEnter = (event: KeyboardEvent) => {
    // While isComposing, Enter picks a suggestion from an input method, such as for Japanese.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!isSending && !isTooLong) onSend();
  };

  return (
    <form
      className="message-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <label htmlFor={`${id}-question`}>{WORDING.questionLabel}</label>
      <div className={`message-field${isDraftInvalid ? " is-error" : ""}`}>
        <textarea
          ref={textBoxRef}
          id={`${id}-question`}
          rows={1}
          placeholder={placeholder}
          value={draft}
          readOnly={isSending}
          aria-invalid={isDraftInvalid}
          aria-describedby={error ? `${id}-error ${id}-usage` : `${id}-usage`}
          onChange={(event) => onChangeDraft(event.target.value)}
          onKeyDown={sendOnEnter}
        />
        <Button type="submit" variant="primary" disabled={isSending || isEmpty || isTooLong}>
          {error?.canRetry ? WORDING.tryAgain : WORDING.ask}
        </Button>
      </div>
      {/* Always present, because screen readers announce only changes inside it. */}
      <div role="status">
        {isSending && (
          <p className="sending">
            <span className="sending-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {state.isBestMoveRequest ? WORDING.lookingForBestMove : WORDING.workingOnAnswer}
          </p>
        )}
      </div>
      {error && (
        <div id={`${id}-error`} className="alert" role="alert">
          <Icon name="alert" />
          <div>
            <strong>{error.title}</strong>
            {error.advice}
          </div>
        </div>
      )}
      <div className="message-form-foot small muted">
        <span id={`${id}-usage`}>
          {formatNumber(usedWordCount)} of {formatNumber(USAGE_WORD_LIMIT)} words used
        </span>
        {isEmpty && !error && <span>{WORDING.typeToSend}</span>}
      </div>
    </form>
  );
}

interface ReadOnlyNoticeProps {
  /** Disables "Start new chat" and says why. */
  newChatDisabledReason?: string;
  onStartNewChat: () => void;
}

function ReadOnlyNotice({ newChatDisabledReason, onStartNewChat }: ReadOnlyNoticeProps) {
  return (
    <div className="message-notice">
      <Icon name="lock" />
      <div>
        <strong>{WORDING.chatIsReadOnly}</strong>
        <p>{newChatDisabledReason ?? WORDING.chatIsReadOnlyAdvice}</p>
      </div>
      <Button
        variant="primary"
        disabled={newChatDisabledReason !== undefined}
        onClick={onStartNewChat}
      >
        {WORDING.startNewChat}
      </Button>
    </div>
  );
}
