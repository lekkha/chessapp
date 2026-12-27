"use client";

import type { CSSProperties, ReactNode } from "react";
import { formatDateAndTime } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { ChatHeader } from "@/ui/chats/ChatHeader";
import { ChatList } from "@/ui/chats/ChatList";
import { SAMPLE_CURRENT_CHAT, SAMPLE_NOW, SAMPLE_PAST_CHATS } from "@/ui/chats/sampleChats";
import { Button, IconButton } from "@/ui/shared/Button";
import { Icon, ICON_NAMES } from "@/ui/shared/Icon";
import { CoachLabel, Logo } from "@/ui/shared/Logo";
import { TextLink } from "@/ui/shared/TextLink";

const COLOUR_TOKENS = [
  "royal-violet",
  "night-board",
  "electric-lilac",
  "soft-ivory",
  "signal-rose",
  "rose-surface",
  "violet-hover",
  "violet-press",
  "border",
  "disabled-fill",
  "muted-text",
  "board-light",
  "board-dark",
];

const ignore = () => {};
const pauseEndsAt = new Date(2026, 11, 28, 15, 40);

/** Every shared component in one place, to compare with designs/components.html. */
export function ComponentPage() {
  const chatListProps = { now: SAMPLE_NOW, onStartNewChat: ignore, onOpenChat: ignore };
  return (
    <main className="component-page">
      <h1 className="heading">Components</h1>
      <Section title="Colours">
        {COLOUR_TOKENS.map((token) => (
          <span
            key={token}
            className="swatch compact-label"
            style={{ "--swatch": `var(--${token})` } as CSSProperties}
          >
            {token}
          </span>
        ))}
      </Section>
      <Section title="Typography">
        <div>
          <p className="headline">Clear rules. Confident moves.</p>
          <p className="heading">Is this your position?</p>
          <p>Castling is a special move that moves your king and a rook together, in one turn.</p>
          <p className="small">Controls and small text</p>
          <p>
            Move a knight to f3 (<span className="notation">Nf3</span>).
          </p>
          <p className="compact-label">3:40 pm</p>
        </div>
      </Section>
      <Section title="Logo and icons">
        <Logo />
        <CoachLabel />
        {ICON_NAMES.map((name) => (
          <Icon key={name} name={name} />
        ))}
      </Section>
      <Section title="Buttons and links">
        <Button variant="primary">Ask Chessmate</Button>
        <Button variant="secondary">{WORDING.startNewChat}</Button>
        <Button variant="secondary" disabledReason={WORDING.alreadyInNewChat}>
          {WORDING.startNewChat}
        </Button>
        <IconButton icon="mic" label="Speak your question" />
        <TextLink href="/privacy">{WORDING.readPrivacyNotice}</TextLink>
      </Section>
      <Section title="Chat list">
        <ChatList
          {...chatListProps}
          currentChat={SAMPLE_CURRENT_CHAT}
          pastChats={SAMPLE_PAST_CHATS}
          openChatId={SAMPLE_CURRENT_CHAT.id}
        />
        <ChatList
          {...chatListProps}
          pastChats={[]}
          newChatDisabledReason={WORDING.alreadyInNewChat}
        />
        <ChatList
          {...chatListProps}
          currentChat={SAMPLE_CURRENT_CHAT}
          pastChats={SAMPLE_PAST_CHATS}
          openChatId={SAMPLE_PAST_CHATS[0]?.id}
          newChatDisabledReason={`Available ${formatDateAndTime(pauseEndsAt)}`}
        />
      </Section>
      <Section title="Header">
        <ChatHeader title={SAMPLE_CURRENT_CHAT.title} canStartNewChat onStartNewChat={ignore} />
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="heading">{title}</h2>
      <div className="component-row">{children}</div>
    </section>
  );
}
