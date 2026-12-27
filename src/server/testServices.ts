import type { ChatReply, Source } from "@/shared/chatApi";
import { BEST_MOVE_BOARD, CASTLING_BOARD } from "@/shared/exampleBoards";
import { RULES_EDITION } from "@/shared/rulesEdition";
import { type AiService, FreeLimitReachedError, type SearchService } from "./services";

/** Stand-ins for the live services. They need no keys and use no free requests. */

const oldSource: Source = {
  title: "A short history of chess rules",
  url: "https://example.org/chess-history",
  publishedOn: "2019-03-12",
  mayBeOutOfDate: true,
};

const TEST_REPLIES = {
  rulesAnswer: {
    type: "rulesAnswer",
    text: `Castling is a special move that moves your king and a rook together, in one turn. It helps you tuck your king away safely.

**How to do it:** move your king two squares towards the rook. Then place that rook on the square the king just crossed.

**You can castle only if:**
- Your king and that rook have not moved yet.
- There are no pieces between them.
- Your king is not in check. Check means it is under attack.
- Your king does not cross or land on a square that is under attack.

In this example, White castles on the king’s side: the king goes to g1 and the rook goes to f1 (\`0-0\`).`,
    article: { number: "3.8.2", inForceFrom: RULES_EDITION.inForceFrom },
    sources: [],
    board: CASTLING_BOARD,
    title: "How castling works",
  },
  webAnswer: {
    type: "rulesAnswer",
    text: "The Laws say White moves first, but they don’t say why. It began as a custom.",
    article: { number: "1.2", inForceFrom: RULES_EDITION.inForceFrom },
    sources: [oldSource],
    title: "Why White moves first",
  },
  ruleNotFound: {
    type: "ruleNotFound",
    text: "I don’t want to guess.",
  },
  otherTopic: { type: "otherTopic", text: "I can only help with chess rules and moves." },
  missingDetails: { type: "missingDetails", text: "Is the queen white or black?" },
  impossiblePosition: {
    type: "impossiblePosition",
    text: "You’ve placed two white kings. Which square is White’s king on?",
  },
  gameOver: { type: "gameOver", text: "It’s checkmate, so White wins." },
  positionToConfirm: {
    type: "positionToConfirm",
    text: "Is this your position?",
    position: BEST_MOVE_BOARD.position,
    isCastlingKnown: false,
    isEnPassantKnown: false,
  },
  bestMove: {
    type: "bestMove",
    text: "Your rook attacks the king along the back row. Its own pawns block the way out.",
    move: "e1e8",
    title: "Checkmate with the rook",
  },
} satisfies Record<string, ChatReply>;

const TEST_FAILURES = ["fails", "timesOut", "brokenReply", "freeLimitReached"] as const;

export type TestScenario = keyof typeof TEST_REPLIES | (typeof TEST_FAILURES)[number];

export const TEST_SCENARIOS = [
  ...(Object.keys(TEST_REPLIES) as (keyof typeof TEST_REPLIES)[]),
  ...TEST_FAILURES,
];

export function isTestScenario(value: unknown): value is TestScenario {
  return TEST_SCENARIOS.some((scenario) => scenario === value);
}

/**
 * Without a scenario, it gives the castling answer. For a confirmed position, it explains the move
 * unless the scenario is a failure.
 */
export function createTestAi(scenario?: TestScenario): AiService {
  return {
    async reply(request, signal) {
      const isFailure = TEST_FAILURES.some((failure) => failure === scenario);
      if (request.type === "explainMove" && !isFailure) {
        return { ...TEST_REPLIES.bestMove, move: request.move };
      }
      const chosen = scenario ?? "rulesAnswer";
      switch (chosen) {
        case "fails":
          throw new Error("Test failure");
        case "timesOut":
          return waitForAbort(signal);
        case "brokenReply":
          return { type: "rulesAnswer" };
        case "freeLimitReached":
          throw new FreeLimitReachedError(new Date(Date.now() + 60 * 60 * 1000));
        default:
          return TEST_REPLIES[chosen];
      }
    },
  };
}

export function createTestSearch(
  scenario: "finds" | "fails" | "timesOut" = "finds",
): SearchService {
  return {
    async findPages(_topic, signal) {
      if (scenario === "fails") throw new Error("Test failure");
      if (scenario === "timesOut") return waitForAbort(signal);
      return [{ source: oldSource, content: "White moving first began as a custom." }];
    },
  };
}

function waitForAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}
