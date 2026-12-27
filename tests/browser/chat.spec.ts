import { expect, test } from "@playwright/test";
import { ask, box, EVERY_BROWSER } from "./ask";
import { ALMOST_AT_LIMIT, askFor, openWithUsedWords } from "./screens";

test(
  "a question gets its answer from the server route",
  { tag: EVERY_BROWSER },
  async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Clear rules. Confident moves.",
    );
    await expect(page.getByRole("button", { name: "Ask Chessmate" })).toBeDisabled();
    await ask(page, "How does castling work?");
    await expect(page.getByRole("main").getByText("Castling is a special move")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
  },
);

test("an answer that contains HTML is shown as plain text", async ({ page }) => {
  const text = "<img src=x onerror=\"document.title='hacked'\"> <b>Hi</b>";
  await page.route("/api/chat", (route) => route.fulfill({ json: { type: "otherTopic", text } }));
  await page.goto("/");
  await ask(page, "Hello");
  await expect(page.getByRole("main").getByText(text)).toBeVisible();
  await expect(page).toHaveTitle("Chessmate");
});

for (const [scenario, message] of [
  ["fails", "Something went wrong on our side"],
  ["freeLimitReached", "Today’s free limit has been reached"],
] as const) {
  test(`the draft stays when the server reports "${scenario}"`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-test-scenario": scenario });
    await page.goto("/");
    await ask(page, "How does castling work?");
    await expect(page.locator(".alert")).toContainText(message);
    await expect(box(page)).toHaveValue("How does castling work?");
    await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  });
}

test(
  "the draft stays when the connection drops",
  { tag: EVERY_BROWSER },
  async ({ page, context }) => {
    await page.goto("/");
    await context.setOffline(true);
    await ask(page, "How does castling work?");
    await expect(page.locator(".alert")).toContainText("We couldn’t get a reply");
    await expect(box(page)).toHaveValue("How does castling work?");
  },
);

test("the box and button stay visible in a short window with a long draft", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 300 }); // A phone with its keyboard open
  await page.goto("/");
  await box(page).fill("A long question about chess\n".repeat(20));
  await expect(box(page)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Ask Chessmate" })).toBeInViewport({ ratio: 1 });
});

test("the Start screen can be scrolled to its end at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const link = page.getByRole("main").getByRole("link", { name: "Read the privacy notice" });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeInViewport({ ratio: 1 });
  await expect(box(page)).toBeInViewport({ ratio: 1 });
});

test("whole boards and their coordinates fit at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/components");
  const boards = page.locator(".board");
  await expect(boards).toHaveCount(8); // Four examples, two in answers and two in position checks
  for (const board of await boards.all()) {
    for (const part of await board.locator("> *").all()) {
      const { x, width } = (await part.boundingBox())!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(320);
    }
  }
});

test("the board is beside the text from 1200 px, and under it below that", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/");
  await ask(page, "How does castling work?");
  const text = page.locator(".answer-text");
  const board = page.locator(".board-example");
  const boxes = async () => [(await text.boundingBox())!, (await board.boundingBox())!] as const;

  let [textBox, boardBox] = await boxes();
  expect(boardBox.x).toBeGreaterThanOrEqual(textBox.x + textBox.width);
  await page.setViewportSize({ width: 1199, height: 900 });
  [textBox, boardBox] = await boxes();
  expect(boardBox.y).toBeGreaterThanOrEqual(textBox.y + textBox.height);
});

test("a position check shows its text, board and buttons in the right places", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-test-scenario": "positionToConfirm" });
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/");
  await ask(page, "What is my best move?");
  const card = page.locator(".position-check");
  const confirm = card.getByRole("button", { name: "Find my best move" });
  const boxes = async () => {
    const parts = [card.locator(".answer-text"), card.locator(".board-example"), confirm];
    return Promise.all(parts.map(async (part) => (await part.boundingBox())!));
  };

  let [text, board, button] = await boxes();
  expect(board!.x).toBeGreaterThanOrEqual(text!.x + text!.width);
  expect(button!.y).toBeLessThan(board!.y + board!.height);
  for (const width of [1199, 320]) {
    await page.setViewportSize({ width, height: 900 });
    [text, board, button] = await boxes();
    expect(board!.y).toBeGreaterThanOrEqual(text!.y + text!.height);
    expect(button!.y).toBeGreaterThanOrEqual(board!.y + board!.height);
    expect(board!.x + board!.width).toBeLessThanOrEqual(width);
  }
});

test(
  "Stockfish chooses the move, and it is shown in the right order",
  { tag: EVERY_BROWSER },
  async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-test-scenario": "positionToConfirm" });
    await page.setViewportSize({ width: 1200, height: 900 });
    const engineRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/engine/")) engineRequests.push(request.url());
    });
    await page.goto("/");
    await ask(page, "What is my best move?");
    const confirm = page.getByRole("button", { name: "Find my best move" });
    await expect(confirm).toBeVisible();
    await expect(box(page)).toHaveValue(""); // The page moves a little until the reply is complete.
    expect(engineRequests).toEqual([]); // It loads only when it is first needed.

    await confirm.click();
    await expect(page.getByRole("heading", { name: "Move your rook to e8 (Re8#)" })).toBeVisible();
    expect(engineRequests.length).toBeGreaterThan(0);
    const parts = [".answer-text", ".board-example", ".engine-note"];
    const boxes = () =>
      Promise.all(parts.map(async (part) => (await page.locator(part).last().boundingBox())!));
    let [text, board, note] = await boxes();
    expect(board!.x).toBeGreaterThanOrEqual(text!.x + text!.width);
    expect(note!.y).toBeLessThan(board!.y + board!.height);
    await page.setViewportSize({ width: 1199, height: 900 });
    [text, board, note] = await boxes();
    expect(board!.y).toBeGreaterThanOrEqual(text!.y + text!.height);
    expect(note!.y).toBeGreaterThanOrEqual(board!.y + board!.height);
  },
);

test("a position can be tried again when the engine does not load", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-test-scenario": "positionToConfirm" });
  await page.route("**/engine/**", (route) => route.abort());
  await page.goto("/");
  await ask(page, "What is my best move?");
  await expect(page.getByRole("button", { name: "Find my best move" })).toBeVisible();
  await expect(box(page)).toHaveValue(""); // The page moves a little until the reply is complete.
  await page.getByRole("button", { name: "Find my best move" }).click();
  const card = page.locator(".position-check");
  await expect(card.getByRole("alert")).toContainText("Best-move advice isn’t available");
  await expect(card.getByRole("button", { name: "Try again" })).toBeFocused();
  await page.unroute("**/engine/**");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Move your rook to e8 (Re8#)" })).toBeVisible();
});

test("the privacy notice opens and returns with the keyboard, and keeps typed text", async ({
  page,
}) => {
  await page.goto("/");
  await box(page).fill("My question");
  await page.getByRole("main").getByRole("link", { name: "Read the privacy notice" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy notice");
  await expect(page).toHaveTitle("Privacy notice · Chessmate");
  await expect(page.getByText(/a short chess topic to Tavily, never your message/)).toBeVisible();
  await page.getByRole("link", { name: "Back to Chessmate" }).press("Enter");
  await expect(box(page)).toHaveValue("My question");
});

test("a long source link wraps at 320 px", async ({ page }) => {
  const source = {
    title: "Chess history",
    url: `https://example.org/${"very-long-page-name".repeat(12)}`,
    publishedOn: null,
    mayBeOutOfDate: true,
  };
  const reply = { type: "rulesAnswer", text: "A custom.", sources: [source] };
  await page.route("/api/chat", (route) => route.fulfill({ json: reply }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await ask(page, "Why does White go first?");
  await expect(page.getByText("This source may be out of date.")).toBeVisible();
  const overflowPx = await page.evaluate(() => {
    const conversation = document.querySelector("main")!;
    return Math.max(
      document.documentElement.scrollWidth - window.innerWidth,
      conversation.scrollWidth - conversation.clientWidth,
    );
  });
  expect(overflowPx).toBeLessThanOrEqual(0);
});

test(
  "a web answer reaches the word limit, and the pause survives a refresh",
  { tag: EVERY_BROWSER },
  async ({ page }) => {
    await openWithUsedWords(page, ALMOST_AT_LIMIT);
    await askFor(page, "webAnswer", "Why does White always go first? ".repeat(3));
    await expect(page.getByText("This source may be out of date.")).toBeVisible();
    await expect(box(page)).toBeHidden();
    await page.reload();
    await expect(page.getByText(/^You can send messages again on/)).toBeVisible();
    await expect(box(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Start new chat" })).toBeDisabled();
  },
);

test(
  "without voice input, there is no microphone and typing works",
  { tag: EVERY_BROWSER },
  async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
        Object.defineProperty(window, name, { value: undefined });
      }
    });
    await page.goto("/");
    await askFor(page, "rulesAnswer");
    await expect(page.getByRole("button", { name: "Speak your question" })).toBeHidden();
  },
);

test("a new answer scrolls into view and leaves focus in the box", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto("/");
  await ask(page, "How does castling work?");
  await ask(page, "And again?");
  const newestAnswer = page.getByRole("article").nth(1);
  await expect(newestAnswer.getByText("Castling is a special move")).toBeInViewport();
  await expect(box(page)).toBeFocused();
});

test(
  "a chat, its board and an unsent message survive a refresh",
  { tag: EVERY_BROWSER },
  async ({ page }) => {
    await page.goto("/");
    await ask(page, "How does castling work?");
    await expect(page.locator(".board")).toBeVisible();
    await box(page).fill("My next question");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
    await expect(page.locator(".board")).toBeVisible();
    await expect(box(page)).toHaveValue("My next question");
  },
);

test("the new chat warning holds focus, and Escape keeps the chat", async ({ page }) => {
  await page.goto("/");
  await ask(page, "How does castling work?");
  await expect(page.locator(".board")).toBeVisible();
  const startNewChat = page.getByRole("button", { name: "Start new chat" });
  await startNewChat.click();
  const dialog = page.getByRole("dialog", { name: "Start a new chat?" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(startNewChat).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
});
