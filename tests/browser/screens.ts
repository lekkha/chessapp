import { expect, type Page } from "@playwright/test";
import { USAGE_WORD_LIMIT } from "../../src/shared/settings";
import { ask, confirmNewChat } from "./ask";

/** L1, L2: a question of ten words or more then reaches the limit. */
export const ALMOST_AT_LIMIT = USAGE_WORD_LIMIT - 10;

/** Opens the app as if this many words had already been used. */
export async function openWithUsedWords(page: Page, wordCount: number) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); // The database now exists.
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open("chessmate");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const transaction = database.transaction("usage", "readwrite");
          transaction.objectStore("usage").put({ wordCount: count }, "usage");
          transaction.onerror = () => reject(transaction.error);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
        };
      }),
    wordCount,
  );
  await page.reload();
}

/** Asks a question that gets this test reply, and waits until the reply is complete. */
export async function askFor(page: Page, scenario: string, question = "How does castling work?") {
  await page.setExtraHTTPHeaders({ "x-test-scenario": scenario });
  await ask(page, question);
  await expect(page.getByRole("article").last()).toBeVisible();
  await expect(page.getByText("Working on your answer…")).toBeHidden();
}

async function openPositionCheck(page: Page) {
  await page.goto("/");
  await askFor(page, "positionToConfirm", "What is my best move?");
}

type OpenScreen = (page: Page) => Promise<void>;

/** The five designed screens (D2). Sizes, contrast and enlarged text are checked on each one. */
const SCREENS: Record<string, OpenScreen> = {
  Start: async (page) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  },
  "Rules answer": async (page) => {
    await page.goto("/");
    await askFor(page, "rulesAnswer");
  },
  "Position check": openPositionCheck,
  "Best move": async (page) => {
    await openPositionCheck(page);
    await page.getByRole("button", { name: "Find my best move" }).click();
    await expect(page.getByRole("heading", { name: "Move your rook to e8 (Re8#)" })).toBeVisible();
  },
  "Web answer and pause": async (page) => {
    await openWithUsedWords(page, ALMOST_AT_LIMIT);
    await askFor(page, "webAnswer", "Why does White always go first? ".repeat(2));
    await expect(
      page.getByText("You’ve reached your 20,000-word limit", { exact: true }),
    ).toBeVisible();
  },
};

/** Other states that a user can reach. */
const STATES: Record<string, OpenScreen> = {
  "Failed message": async (page) => {
    await page.setExtraHTTPHeaders({ "x-test-scenario": "fails" });
    await page.goto("/");
    await ask(page, "How does castling work?");
    await expect(page.locator(".message-area .alert")).toBeVisible();
  },
  "Read-only chat": async (page) => {
    await page.goto("/");
    await askFor(page, "rulesAnswer");
    await page.getByRole("button", { name: "Start new chat" }).last().click();
    await confirmNewChat(page);
    const openChats = page.getByRole("button", { name: "Open chats" });
    if (await openChats.isVisible()) await openChats.click();
    await page.getByRole("button", { name: /How castling works.*Read only/ }).click();
    await expect(page.getByText("This chat is read only")).toBeVisible();
  },
  "Rule not found": async (page) => {
    await page.goto("/");
    await askFor(page, "ruleNotFound");
  },
};

export const ALL_SCREENS = Object.entries({ ...SCREENS, ...STATES });
