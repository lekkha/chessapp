import { expect, type Page, test } from "@playwright/test";
import { ask } from "./ask";

const box = (page: Page) => page.getByRole("textbox", { name: "Your chess question" });

test("a question gets its answer from the server route", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Clear rules. Confident moves.");
  await expect(page.getByRole("button", { name: "Ask Chessmate" })).toBeDisabled();
  await ask(page, "How does castling work?");
  await expect(page.getByText("Castling moves your king and a rook together")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
});

test("an answer that contains HTML is shown as plain text", async ({ page }) => {
  const text = "<img src=x onerror=\"document.title='hacked'\"> <b>Hi</b>";
  await page.route("/api/chat", (route) => route.fulfill({ json: { type: "otherTopic", text } }));
  await page.goto("/");
  await ask(page, "Hello");
  await expect(page.getByText(text)).toBeVisible();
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

test("the draft stays when the connection drops", async ({ page, context }) => {
  await page.goto("/");
  await context.setOffline(true);
  await ask(page, "How does castling work?");
  await expect(page.locator(".alert")).toContainText("We couldn’t get a reply");
  await expect(box(page)).toHaveValue("How does castling work?");
});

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
  await expect(boards).toHaveCount(4);
  for (const board of await boards.all()) {
    for (const part of await board.locator("> *").all()) {
      const { x, width } = (await part.boundingBox())!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(320);
    }
  }
});
