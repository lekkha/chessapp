import { WORDING } from "@/shared/wording";
import { CoachLabel } from "@/ui/shared/Logo";
import type { ChatMessage } from "./chat";

/** Shows messages as plain text. SCRUM-12 adds Article tags, boards and scrolling to new answers. */
export function Conversation({ messages }: { messages: ChatMessage[] }) {
  return messages.map((message, index) =>
    message.author === "user" ? (
      <p key={index} className="user-message">
        <span className="screen-reader-only">{WORDING.youSaid} </span>
        {message.text}
      </p>
    ) : (
      <article key={index} className="coach-message">
        <CoachLabel />
        <p>{message.reply.text}</p>
      </article>
    ),
  );
}
