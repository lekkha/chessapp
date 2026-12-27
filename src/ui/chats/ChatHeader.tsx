import type { Ref } from "react";
import { WORDING } from "@/shared/wording";
import { IconButton } from "@/ui/shared/Button";
import { Logo } from "@/ui/shared/Logo";

export interface ChatHeaderProps {
  /** Missing on the Start screen, which shows the logo instead. */
  title?: string;
  canStartNewChat: boolean;
  onStartNewChat: () => void;
  isDrawerOpen?: boolean;
  drawerId?: string;
  onOpenDrawer?: () => void;
  menuButtonRef?: Ref<HTMLButtonElement>;
}

export function ChatHeader({
  title,
  canStartNewChat,
  onStartNewChat,
  isDrawerOpen = false,
  drawerId,
  onOpenDrawer,
  menuButtonRef,
}: ChatHeaderProps) {
  const isStartScreen = title === undefined;
  return (
    <header className={`chat-header${isStartScreen ? " chat-header-start" : ""}`}>
      <IconButton
        ref={menuButtonRef}
        icon="menu"
        label={WORDING.openChats}
        isOnlyBelowSmallDesktop
        aria-expanded={isDrawerOpen}
        aria-controls={drawerId}
        onClick={onOpenDrawer}
      />
      {isStartScreen ? <Logo /> : <h1 className="column heading">{title}</h1>}
      {!isStartScreen && canStartNewChat && (
        <IconButton
          icon="new"
          label={WORDING.startNewChat}
          isOnlyBelowSmallDesktop
          onClick={onStartNewChat}
        />
      )}
    </header>
  );
}
