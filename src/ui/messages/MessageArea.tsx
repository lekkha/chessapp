import { type KeyboardEvent, type RefObject, useId, useRef } from "react";
import { countWords } from "@/shared/countWords";
import { formatNumber } from "@/shared/formatNumber";
import { MESSAGE_WORD_LIMIT, USAGE_WORD_LIMIT } from "@/shared/settings";
import { WORDING } from "@/shared/wording";
import { Button } from "@/ui/shared/Button";
import { Icon } from "@/ui/shared/Icon";
import { describeError, VOICE_PROBLEMS } from "./describeError";
import { ErrorAlert } from "./ErrorAlert";
import { describePauseEnd, PausedNotice } from "./PausedNotice";
import { SendingStatus } from "./SendingStatus";
import type { MessageError } from "./sendMessage";
import { useVoiceInput } from "./useVoiceInput";
import { VoiceButton } from "./VoiceButton";

export type MessageAreaState =
  | { name: "ready" }
  | { name: "sending"; isBestMoveRequest: boolean }
  | { name: "failed"; error: MessageError }
  | { name: "paused"; pauseEndsAt: Date; startedWhileOpen: boolean }
  | { name: "readOnly"; /** Set during a pause */ pauseEndsAt?: Date };

/** The states that show the text box. */
export type MessageFormState = Exclude<MessageAreaState, { name: "readOnly" | "paused" }>;

interface MessageAreaProps
  extends Omit<MessageFormProps, "state">, Omit<ReadOnlyNoticeProps, "pauseEndsAt"> {
  state: MessageAreaState;
}

export function MessageArea({
  state,
  newChatDisabledReason,
  onStartNewChat,
  ...formProps
}: MessageAreaProps) {
  if (state.name === "readOnly") {
    const { pauseEndsAt } = state;
    return <ReadOnlyNotice {...{ pauseEndsAt, newChatDisabledReason, onStartNewChat }} />;
  }
  if (state.name === "paused") {
    const { pauseEndsAt, startedWhileOpen } = state;
    return <PausedNotice {...{ pauseEndsAt, startedWhileOpen }} unsentDraft={formProps.draft} />;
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
  textBoxRef?: RefObject<HTMLTextAreaElement | null>;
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
  const ownTextBoxRef = useRef<HTMLTextAreaElement>(null);
  const boxRef = textBoxRef ?? ownTextBoxRef;
  const isSending = state.name === "sending";
  const voice = useVoiceInput({ draft, isSending, onChangeDraft });
  const { isListening } = voice;

  const draftWordCount = countWords(draft);
  const isEmpty = draftWordCount === 0;
  const isTooLong = draftWordCount > MESSAGE_WORD_LIMIT;
  const cannotSend = isSending || isListening || isTooLong;

  const messageError: MessageError | undefined = isTooLong
    ? { code: "messageTooLong" }
    : state.name === "failed" && !isListening && !voice.problem
      ? state.error
      : undefined;
  const isDraftInvalid =
    messageError?.code === "emptyMessage" || messageError?.code === "messageTooLong";
  const sendingError = messageError && describeError(messageError, { type: "message", draft });
  const error = sendingError ?? (voice.problem && VOICE_PROBLEMS[voice.problem]);

  const send = () => {
    if (cannotSend) return;
    voice.clearProblem();
    onSend();
  };
  const sendOnEnter = (event: KeyboardEvent) => {
    // While isComposing, Enter picks a suggestion from an input method, such as for Japanese.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };
  const stopListening = () => {
    voice.stop();
    boxRef.current?.focus(); // To check the words.
  };

  let fieldState = "";
  if (isListening) fieldState = " is-listening";
  else if (isDraftInvalid) fieldState = " is-error";

  return (
    <form
      className="message-form"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <label htmlFor={`${id}-question`}>{WORDING.questionLabel}</label>
      <div className={`message-field${fieldState}`}>
        <textarea
          ref={boxRef}
          id={`${id}-question`}
          rows={1}
          placeholder={placeholder}
          value={draft}
          readOnly={isSending || isListening}
          aria-invalid={isDraftInvalid}
          aria-describedby={error ? `${id}-error ${id}-usage` : `${id}-usage`}
          onChange={(event) => {
            voice.clearProblem();
            onChangeDraft(event.target.value);
          }}
          onKeyDown={sendOnEnter}
        />
        {voice.isSupported && (
          <VoiceButton
            isListening={isListening}
            disabled={isSending}
            onStart={voice.start}
            onStop={stopListening}
          />
        )}
        <Button type="submit" variant="primary" disabled={cannotSend || isEmpty}>
          {sendingError?.canRetry ? WORDING.tryAgain : WORDING.ask}
        </Button>
      </div>
      {/* Always present, because screen readers announce only changes inside it. */}
      <div role="status">
        {isListening && <p className="listening small muted">{WORDING.listening}</p>}
        {isSending && (
          <SendingStatus
            text={state.isBestMoveRequest ? WORDING.lookingForBestMove : WORDING.workingOnAnswer}
          />
        )}
      </div>
      {error && <ErrorAlert id={`${id}-error`} title={error.title} advice={error.advice} />}
      <div className="message-form-foot small muted">
        <span id={`${id}-usage`}>
          {formatNumber(usedWordCount)} of {formatNumber(USAGE_WORD_LIMIT)} words used
        </span>
        {isEmpty && !error && !isListening && <span>{WORDING.typeToSend}</span>}
      </div>
    </form>
  );
}

interface ReadOnlyNoticeProps {
  pauseEndsAt?: Date;
  /** Disables "Start new chat" and says why. */
  newChatDisabledReason?: string;
  onStartNewChat: () => void;
}

function ReadOnlyNotice({
  pauseEndsAt,
  newChatDisabledReason,
  onStartNewChat,
}: ReadOnlyNoticeProps) {
  const advice = pauseEndsAt
    ? describePauseEnd(pauseEndsAt)
    : (newChatDisabledReason ?? WORDING.chatIsReadOnlyAdvice);
  return (
    <div className="message-notice">
      <Icon name="lock" />
      <div>
        <strong>{WORDING.chatIsReadOnly}</strong>
        <p>{advice}</p>
      </div>
      {!pauseEndsAt && (
        <Button
          variant="primary"
          disabled={newChatDisabledReason !== undefined}
          onClick={onStartNewChat}
        >
          {WORDING.startNewChat}
        </Button>
      )}
    </div>
  );
}
