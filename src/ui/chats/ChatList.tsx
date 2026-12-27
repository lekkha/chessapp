import type { Ref } from "react";
import { formatChatDate } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { Button, IconButton } from "@/ui/shared/Button";
import { Icon } from "@/ui/shared/Icon";
import { Logo } from "@/ui/shared/Logo";
import { TextLink } from "@/ui/shared/TextLink";
import type { ChatSummary } from "./chatSummary";

export interface ChatListProps {
  /** Missing until a new chat has its first answer. */
  currentChat?: ChatSummary;
  pastChats: ChatSummary[];
  openChatId?: string;
  now: Date;
  /** Set when leaving the page would lose something. */
  opensPrivacyInNewTab?: boolean;
  /** Disables "Start new chat" and says why. */
  newChatDisabledReason?: string;
  onStartNewChat: () => void;
  onOpenChat: (chatId: string) => void;
}

interface DrawerProps {
  id?: string;
  isDrawerOpen?: boolean;
  onCloseDrawer?: () => void;
  closeButtonRef?: Ref<HTMLButtonElement>;
}

export function ChatList({
  currentChat,
  pastChats,
  openChatId,
  now,
  opensPrivacyInNewTab,
  newChatDisabledReason,
  onStartNewChat,
  onOpenChat,
  id,
  isDrawerOpen = false,
  onCloseDrawer,
  closeButtonRef,
}: ChatListProps & DrawerProps) {
  const isFirstVisit = !currentChat && pastChats.length === 0;
  return (
    <aside
      id={id}
      className={`chat-list${isDrawerOpen ? " is-open" : ""}`}
      aria-label={WORDING.chatList}
    >
      <div className="chat-list-top">
        <Logo />
        <IconButton
          ref={closeButtonRef}
          icon="close"
          label={WORDING.closeChats}
          isOnlyBelowSmallDesktop
          onClick={onCloseDrawer}
        />
      </div>
      <div className="new-chat">
        <Button variant="secondary" disabledReason={newChatDisabledReason} onClick={onStartNewChat}>
          {WORDING.startNewChat}
        </Button>
      </div>
      {currentChat && (
        <section className="chat-group">
          <h2>{WORDING.currentChat}</h2>
          <ChatRow
            chat={currentChat}
            isOpen={currentChat.id === openChatId}
            onOpenChat={onOpenChat}
          />
        </section>
      )}
      <section className="chat-group">
        <h2>{WORDING.pastChats}</h2>
        {pastChats.length === 0 ? (
          <p className="small muted">{WORDING.noPastChats}</p>
        ) : (
          <ul>
            {pastChats.map((chat) => (
              <li key={chat.id}>
                <ChatRow
                  chat={chat}
                  isOpen={chat.id === openChatId}
                  lastUsedLabel={formatChatDate(chat.lastUsedAt, now)}
                  onOpenChat={onOpenChat}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      {!isFirstVisit && (
        <div className="chat-list-foot small muted">
          <p>{WORDING.savedInBrowser}</p>
          <TextLink href="/privacy" opensInNewTab={opensPrivacyInNewTab}>
            {WORDING.readPrivacyNotice}
          </TextLink>
        </div>
      )}
    </aside>
  );
}

interface ChatRowProps {
  chat: ChatSummary;
  isOpen: boolean;
  /** Set for past chats, which are read only. Example: "Yesterday" */
  lastUsedLabel?: string;
  onOpenChat: (chatId: string) => void;
}

function ChatRow({ chat, isOpen, lastUsedLabel, onOpenChat }: ChatRowProps) {
  return (
    <button
      type="button"
      className="chat-row"
      aria-current={isOpen ? "page" : undefined}
      onClick={() => onOpenChat(chat.id)}
    >
      {chat.title}
      {lastUsedLabel && (
        <span className="chat-row-details">
          <Icon name="lock" />
          {WORDING.readOnly} · {lastUsedLabel}
        </span>
      )}
    </button>
  );
}
