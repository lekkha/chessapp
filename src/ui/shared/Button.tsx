import { type ComponentProps, useId } from "react";
import { Icon, type IconName } from "./Icon";

interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  variant: "primary" | "secondary";
  /** Disables the button and shows why below it. Use `disabled` if the reason is shown elsewhere. */
  disabledReason?: string;
}

export function Button({ variant, disabledReason, disabled = false, ...buttonProps }: ButtonProps) {
  const reasonId = useId();
  const hasReason = disabledReason !== undefined;
  return (
    <>
      <button
        type="button"
        className={`button button-${variant}`}
        disabled={disabled || hasReason}
        aria-describedby={hasReason ? reasonId : undefined}
        {...buttonProps}
      />
      {hasReason && (
        <p id={reasonId} className="small muted">
          {disabledReason}
        </p>
      )}
    </>
  );
}

interface IconButtonProps extends Omit<ComponentProps<"button">, "className" | "children"> {
  icon: IconName;
  /** Read by screen readers, because the button shows no text. */
  label: string;
  isOnlyBelowSmallDesktop?: boolean;
}

export function IconButton({
  icon,
  label,
  isOnlyBelowSmallDesktop = false,
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={`button button-icon${isOnlyBelowSmallDesktop ? " below-small-desktop" : ""}`}
      aria-label={label}
      {...buttonProps}
    >
      <Icon name={icon} />
    </button>
  );
}
