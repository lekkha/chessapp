import { expect, type Locator, type Page, test } from "@playwright/test";
import { findAccessibilityProblems } from "./accessibility";
import { ask, box } from "./ask";
import { ALL_SCREENS, askFor } from "./screens";

const openChats = (page: Page) => page.getByRole("button", { name: "Open chats" });

/** D8 to D10: finds wrong scrolling, parts that are cut off, and controls that are too small. */
async function findLayoutProblems(page: Page, { canPageScroll = false } = {}): Promise<string[]> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate((canScroll) => {
    const isShown = (element: Element) =>
      element.checkVisibility({ visibilityProperty: true }) &&
      !element.closest(".screen-reader-only");
    const name = (element: Element) => element.outerHTML.slice(0, 120);
    const problems: string[] = [];
    for (const area of [document.documentElement, document.querySelector("main")!]) {
      if (area.scrollWidth > area.clientWidth) problems.push(`scrolls sideways: ${area.tagName}`);
    }
    const { scrollHeight, clientHeight } = document.documentElement;
    if (!canScroll) {
      if (scrollHeight > clientHeight) problems.push("the whole page scrolls, not just the chat");
      if (document.querySelector("main")!.clientHeight < 100) problems.push("no room for the chat");
    }
    for (const element of [...document.querySelectorAll("body *")].filter(isShown)) {
      const { left, right, width, height } = element.getBoundingClientRect();
      if (width > 0 && (left < -1 || right > window.innerWidth + 1)) {
        problems.push(`cut off: ${name(element)}`);
      }
      const isControl = element.matches("button, a, textarea");
      if (isControl && (width < 43.9 || height < 43.9)) {
        problems.push(`too small (${width} × ${height}): ${name(element)}`);
      }
    }
    return problems;
  }, canPageScroll);
}

/** Without motion, because moving parts have other sizes and fading text has too little contrast. */
const stillAt = (width: number) =>
  ({ viewport: { width, height: 812 }, reducedMotion: "reduce" }) as const;

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`every screen fits at ${width} px`, async ({ browser }) => {
    test.slow();
    for (const [name, open] of ALL_SCREENS) {
      const context = await browser.newContext(stillAt(width));
      const page = await context.newPage();
      await open(page);
      expect(await findLayoutProblems(page), name).toEqual([]);
      await context.close();
    }
  });
}

for (const width of [375, 1440]) {
  test(`every screen has enough contrast at ${width} px`, async ({ browser }) => {
    test.slow();
    for (const [name, open] of ALL_SCREENS) {
      const context = await browser.newContext(stillAt(width));
      const page = await context.newPage();
      await open(page);
      expect(await findAccessibilityProblems(page), name).toEqual([]);
      await context.close();
    }
  });
}

for (const width of [375, 1440]) {
  test(`every screen works with text at 200% on ${width} px`, async ({ browser }) => {
    test.slow();
    for (const [name, open] of ALL_SCREENS) {
      const context = await browser.newContext(stillAt(width));
      const page = await context.newPage();
      const devTools = await context.newCDPSession(page);
      await devTools.send("Page.setFontSizes", { fontSizes: { standard: 32 } }); // Usually 16
      await open(page); // This also sends a message.
      // On a phone, an error and the box fill the window, so the page scrolls to reach the rest.
      const canPageScroll = name === "Failed message";
      expect(await findLayoutProblems(page, { canPageScroll }), name).toEqual([]);
      await context.close();
    }
  });
}

test("nothing moves when reduced motion is on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    const movements: string[] = [];
    Object.assign(window, { movements });
    for (const type of ["animationstart", "transitionrun"]) {
      document.addEventListener(type, ({ target }) => {
        movements.push(`${type}: ${(target as Element).className}`);
      });
    }
  });
  await page.goto("/");
  await askFor(page, "rulesAnswer");
  await openChats(page).click();
  await page.getByRole("button", { name: "Close chats" }).hover();
  await page.keyboard.press("Escape");
  await expect(openChats(page)).toBeFocused();
  expect(await page.evaluate(() => (window as { movements?: string[] }).movements)).toEqual([]);
});

test("turning the phone keeps the open chat and the typed text", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await askFor(page, "rulesAnswer");
  await box(page).fill("My next question");
  for (const [width, height] of [
    [812, 375],
    [375, 812],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
    await expect(box(page)).toHaveValue("My next question");
    expect(await findLayoutProblems(page)).toEqual([]);
  }
});

for (const [width, height] of [
  [320, 300],
  [375, 330],
] as const) {
  test(`an error, the box and the button can be reached at ${width} × ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height }); // A phone with its keyboard open
    await page.setExtraHTTPHeaders({ "x-test-scenario": "fails" });
    await page.goto("/");
    await ask(page, "How does castling work?");
    const alert = page.locator(".message-area .alert");
    for (const part of [alert, box(page), page.getByRole("button", { name: "Try again" })]) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeInViewport({ ratio: 0.99 }); // Sizes can be a fraction of a pixel.
    }
  });
}

/** Presses Tab until this has focus, as someone without a mouse would. */
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let press = 0; press < 30; press++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The keyboard cannot reach it");
}
const press = async (page: Page, name: string | RegExp) => {
  await tabTo(page, page.getByRole("button", { name }).last());
  await page.keyboard.press("Enter");
};
const expectFocusKept = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");

test("everything works with only a keyboard, and changes are announced", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const announced = page.locator("[aria-live=polite]").last();
  await page.setExtraHTTPHeaders({ "x-test-scenario": "fails" });
  await page.goto("/");

  await tabTo(page, box(page));
  await page.keyboard.type("What is my best move?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".message-area").getByRole("alert")).toBeVisible();
  await expectFocusKept(page);

  await page.setExtraHTTPHeaders({ "x-test-scenario": "positionToConfirm" });
  await press(page, "Try again");
  await expect(announced).toContainText("Is this your position?");
  await expect(box(page)).toHaveValue("");
  await expectFocusKept(page);

  await tabTo(page, page.getByRole("button", { name: "Open chats" }));
  await page.keyboard.press("Tab");
  await press(page, "Find my best move");
  await expect(announced).toContainText("Best move: Move your rook to e8.");
  await expectFocusKept(page);

  await press(page, "Start new chat");
  await press(page, "Start new chat");
  await expect(box(page)).toBeFocused();
  await press(page, "Open chats");
  await expect(page.getByRole("button", { name: "Close chats" })).toBeFocused();
  await press(page, /Read only/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByText("This chat is read only")).toBeVisible();
});
