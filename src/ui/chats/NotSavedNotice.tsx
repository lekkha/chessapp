import { WORDING } from "@/shared/wording";
import { Icon } from "@/ui/shared/Icon";

export function NotSavedNotice() {
  return (
    <div className="not-saved-notice" role="alert">
      <Icon name="alert" />
      <div>
        <strong>{WORDING.notSaved}</strong>
        <p>{WORDING.notSavedAdvice}</p>
      </div>
    </div>
  );
}
