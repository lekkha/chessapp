import { Fragment, useEffect, useRef } from "react";
import { formatTime } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { CoachMessage } from "@/ui/messages/CoachMessage";
import type { PositionActions } from "@/ui/messages/PositionCheck";
import { type ChatMessage, findOpenPosition } from "./chat";

interface ConversationProps {
  messages: ChatMessage[];
  /** Past chats open at the first message, and the current chat at its newest answer. */
  startsAtTop: boolean;
  /** L2: the message sent at this time reached the word limit, so its time is shown. */
  limitReachedAt?: Date;
  /** Missing in a read-only chat, where positions can only be read. */
  positionActions?: PositionActions;
}

/** Give it the chat's ID as its key, so that each chat scrolls to its own place. */
export function Conversation({
  messages,
  startsAtTop,
  limitReachedAt,
  positionActions,
}: ConversationProps) {
  const firstMessageRef = useRef<HTMLParagraphElement>(null);
  const newestAnswerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const target = startsAtTop ? firstMessageRef.current : newestAnswerRef.current;
    target?.scrollIntoView({ block: "start" });
  }, [messages.length, startsAtTop]);

  const openPositionIndex = findOpenPosition(messages)?.index;
  return messages.map((message, index) =>
    message.author === "user" ? (
      <Fragment key={index}>
        <p ref={index === 0 ? firstMessageRef : undefined} className="message user-message">
          <span className="screen-reader-only">{WORDING.youSaid} </span>
          {message.text}
        </p>
        {limitReachedAt && message.sentAt?.getTime() === limitReachedAt.getTime() && (
          <p className="sent-at compact-label muted">{formatTime(message.sentAt)}</p>
        )}
      </Fragment>
    ) : (
      <CoachMessage
        key={index}
        ref={index === messages.length - 1 ? newestAnswerRef : undefined}
        reply={message.reply}
        isConfirmed={message.isConfirmed}
        positionActions={index === openPositionIndex ? positionActions : undefined}
      />
    ),
  );
}
