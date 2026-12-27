import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** P2: the parts of the browser's speech recognition that we use. TypeScript does not include it. */
interface SpeechRecognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: Iterable<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionClass = new () => SpeechRecognition;

function findSpeechRecognition(): SpeechRecognitionClass | undefined {
  const browser = window as {
    SpeechRecognition?: SpeechRecognitionClass;
    webkitSpeechRecognition?: SpeechRecognitionClass;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export type VoiceProblem = "microphoneOff" | "nothingHeard" | "voiceInputFailed";

interface Options {
  draft: string;
  isSending: boolean;
  onChangeDraft: (draft: string) => void;
}

/**
 * P2, P4: adds spoken words to the draft. The browser turns speech into text, so the app never
 * receives audio. It listens until the user pauses, because on Android a longer session repeats words.
 */
export function useVoiceInput({ draft, isSending, onChangeDraft }: Options) {
  // P3: the server cannot know, so the button appears once the page runs in a browser that has it.
  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    () => findSpeechRecognition() !== undefined,
    () => false,
  );
  const [isListening, setIsListening] = useState(false);
  const [problem, setProblem] = useState<VoiceProblem>();
  const recognitionRef = useRef<SpeechRecognition>(null);
  const spokenDraftRef = useRef(draft);

  useEffect(() => {
    // Something else changed the draft, such as an example question, so later words must not undo it.
    if (draft !== spokenDraftRef.current) recognitionRef.current?.abort();
  }, [draft]);

  useEffect(() => {
    // "Find my best move" works while listening. Later words would then hide its progress.
    if (isSending) recognitionRef.current?.abort();
  }, [isSending]);

  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort(); // The words so far are already in the draft.
    },
    [],
  );

  const start = () => {
    const Recognition = findSpeechRecognition();
    if (!Recognition || recognitionRef.current) return;
    const recognition = new Recognition();
    recognition.lang = navigator.language.startsWith("en") ? navigator.language : "en-GB";
    recognition.interimResults = true;

    const textBefore = draft.trimEnd();
    spokenDraftRef.current = draft;
    let result: VoiceProblem | "heard" | "cancelled" = "nothingHeard";
    recognition.onresult = ({ results }) => {
      const words = [...results].map((options) => options[0]?.transcript ?? "").join("");
      if (words.trim() === "") return;
      result = "heard";
      spokenDraftRef.current = [textBefore, words.trim()].filter(Boolean).join(" ");
      onChangeDraft(spokenDraftRef.current);
    };
    recognition.onerror = ({ error }) => {
      if (error === "aborted") result = "cancelled";
      else if (error === "not-allowed" || error === "service-not-allowed") result = "microphoneOff";
      else if (error !== "no-speech") result = "voiceInputFailed";
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setProblem(result === "heard" || result === "cancelled" ? undefined : result);
    };

    setProblem(undefined);
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch {
      setProblem("voiceInputFailed");
    }
  };

  return {
    isSupported,
    isListening,
    problem,
    start,
    stop: () => recognitionRef.current?.stop(),
    clearProblem: () => setProblem(undefined),
  };
}

const subscribeToNothing = () => () => {};
