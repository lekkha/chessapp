"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  BEST_MOVE_BOARD,
  CASTLING_BOARD,
  NOT_ALLOWED_BOARD,
  STARTING_POSITION_BOARD,
} from "@/shared/exampleBoards";
import { formatDateAndTime } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { Board } from "@/ui/board/Board";
import type { ChatReply, Source } from "@/shared/chatApi";
import { RULES_EDITION } from "@/shared/rulesEdition";
import { ChatHeader } from "@/ui/chats/ChatHeader";
import { ChatList } from "@/ui/chats/ChatList";
import { SAMPLE_CURRENT_CHAT, SAMPLE_NOW, SAMPLE_PAST_CHATS } from "@/ui/chats/sampleChats";
import { NotSavedNotice } from "@/ui/chats/NotSavedNotice";
import { CoachMessage } from "@/ui/messages/CoachMessage";
import { MessageArea, type MessageAreaState } from "@/ui/messages/MessageArea";
import { type ConfirmationState, PositionCheck } from "@/ui/messages/PositionCheck";
import type { MessageError } from "@/ui/messages/sendMessage";
import { WebSources } from "@/ui/messages/WebSources";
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

const EXAMPLE_BOARDS = [
  STARTING_POSITION_BOARD,
  CASTLING_BOARD,
  BEST_MOVE_BOARD,
  NOT_ALLOWED_BOARD,
];

const REPLIES: ChatReply[] = [
  {
    type: "rulesAnswer",
    text: "Castling moves your king and a rook together.\n\n**You can castle only if:**\n- Your king and that rook have not moved yet.\n- There are no pieces between them.\n\nThis is written `0-0`.",
    article: { number: "3.8.2", inForceFrom: RULES_EDITION.inForceFrom },
    sources: [],
    board: CASTLING_BOARD,
  },
  { type: "ruleNotFound", text: "I don’t want to guess." },
  { type: "otherTopic", text: "I can only help with chess rules and moves." },
  { type: "missingDetails", text: "Is the queen white or black? Whose turn is it?" },
  { type: "impossiblePosition", text: "You’ve placed two white kings, on e1 and g1." },
  { type: "gameOver", text: "It’s checkmate, so White wins." },
  {
    type: "bestMove",
    text: "Your rook attacks the king along the back row. Its own pawns block the way out.",
    move: "e1e8",
    position: BEST_MOVE_BOARD.position,
  },
];

const EXAMPLE_SOURCES: Source[] = [
  ["Why White moves first", "white-moves-first", "2024-05-14", false],
  ["A short history of chess rules", "chess-history", "2019-03-12", true],
  ["Chess openings and customs", "chess-customs", null, true],
].map(([title, page, publishedOn, mayBeOutOfDate]) => ({
  title,
  url: `https://example.org/${page}`,
  publishedOn,
  mayBeOutOfDate,
})) as Source[];

const CONFIRMATION_STATES: ConfirmationState[] = [
  { name: "waiting" },
  { name: "failed", error: { code: "noBestMove" } },
];

const ignore = () => {};
const pauseEndsAt = new Date(2026, 11, 28, 15, 40);

const question = "How does the knight move?";
const failed = (code: MessageError["code"], tryAgainAt?: Date): MessageAreaState => ({
  name: "failed",
  error: { code, tryAgainAt },
});
const MESSAGE_AREAS: { state: MessageAreaState; draft: string }[] = [
  { state: { name: "ready" }, draft: question },
  { state: { name: "ready" }, draft: "" },
  { state: { name: "sending", isBestMoveRequest: false }, draft: question },
  { state: { name: "sending", isBestMoveRequest: true }, draft: "What’s my best move?" },
  { state: failed("emptyMessage"), draft: "" },
  { state: failed("noReply"), draft: question },
  { state: failed("serverError"), draft: question },
  { state: { name: "ready" }, draft: "Why? ".repeat(1_120).trim() },
  { state: failed("tooManyMessages"), draft: question },
  { state: failed("freeLimitReached", pauseEndsAt), draft: question },
  { state: { name: "readOnly" }, draft: "" },
  { state: { name: "readOnly", pauseEndsAt }, draft: "" },
  { state: { name: "paused", pauseEndsAt, startedWhileOpen: false }, draft: "" },
  { state: { name: "paused", pauseEndsAt, startedWhileOpen: false }, draft: question },
];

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
      <Section title="Boards and pieces">
        {EXAMPLE_BOARDS.map((board) => (
          <Board key={board.caption} data={board} />
        ))}
      </Section>
      <Section title="Messages">
        <p className="message user-message">How does castling work?</p>
        {REPLIES.map((reply) => (
          <CoachMessage key={reply.type} reply={reply} />
        ))}
        <WebSources sources={EXAMPLE_SOURCES} />
      </Section>
      <Section title="Position check">
        {CONFIRMATION_STATES.map((state) => (
          <PositionCheck
            key={state.name}
            position={BEST_MOVE_BOARD.position}
            isConfirmed={false}
            actions={{
              state,
              isBusy: false,
              isPaused: false,
              canConfirm: true,
              onConfirm: ignore,
              onChange: ignore,
            }}
          />
        ))}
        <PositionCheck position={BEST_MOVE_BOARD.position} isConfirmed />
      </Section>
      <Section title="Notices">
        <NotSavedNotice />
      </Section>
      <Section title="Message area">
        {MESSAGE_AREAS.map(({ state, draft }, index) => (
          <div key={index} className="message-area">
            <MessageArea
              state={state}
              draft={draft}
              usedWordCount={1_204}
              onChangeDraft={ignore}
              onSend={ignore}
              onStartNewChat={ignore}
            />
          </div>
        ))}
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
