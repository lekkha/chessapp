import { WORDING } from "@/shared/wording";
import { Button } from "@/ui/shared/Button";
import { Icon } from "@/ui/shared/Icon";
import { KnightMark } from "@/ui/shared/Logo";
import { TextLink } from "@/ui/shared/TextLink";
import { EXAMPLE_QUESTIONS } from "./exampleQuestions";

interface StartScreenProps {
  /** During a pause, there is no message box to fill. */
  areExamplesDisabled: boolean;
  /** Set when leaving the page would lose something. */
  opensPrivacyInNewTab: boolean;
  onChooseExample: (question: string) => void;
}

export function StartScreen({
  areExamplesDisabled,
  opensPrivacyInNewTab,
  onChooseExample,
}: StartScreenProps) {
  return (
    <div className="start">
      <KnightMark />
      <h1 className="headline">
        Clear rules. <br />
        Confident moves.
      </h1>
      <p className="start-intro">{WORDING.welcome}</p>
      <section className="examples">
        <h2>{WORDING.tryAsking}</h2>
        <div className="actions">
          {Object.values(EXAMPLE_QUESTIONS).map(({ label, question }) => (
            <Button
              key={label}
              variant="secondary"
              disabled={areExamplesDisabled}
              onClick={() => onChooseExample(question)}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>
      <section className="card privacy-note small">
        <Icon name="lock" />
        <div>
          <h2>{WORDING.privacyNoteTitle}</h2>
          <p>{WORDING.privacyNote}</p>
          <TextLink href="/privacy" opensInNewTab={opensPrivacyInNewTab}>
            {WORDING.readPrivacyNotice}
          </TextLink>
        </div>
      </section>
    </div>
  );
}
