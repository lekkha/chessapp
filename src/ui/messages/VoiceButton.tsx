import { WORDING } from "@/shared/wording";
import { Icon } from "@/ui/shared/Icon";

interface VoiceButtonProps {
  isListening: boolean;
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
}

/** One button in both states, so that it keeps keyboard focus when listening starts or ends. */
export function VoiceButton({ isListening, disabled, onStart, onStop }: VoiceButtonProps) {
  return (
    <button
      type="button"
      className={`button ${isListening ? "button-secondary" : "button-icon"}`}
      aria-label={isListening ? undefined : WORDING.speakQuestion}
      disabled={disabled}
      onClick={isListening ? onStop : onStart}
    >
      <Icon name={isListening ? "stop" : "mic"} />
      {isListening && WORDING.stopListening}
    </button>
  );
}
