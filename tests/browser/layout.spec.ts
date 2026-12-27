import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { ask, confirmNewChat } from "./ask";

const menuButton = (page: Page) => page.getByRole("button", { name: "Open chats" });
const chatList = (page: Page) => page.getByRole("complementary", { name: "Chats" });

/** The test AI answers every question about castling. */
async function startChat(page: Page) {
  await page.goto("/");
  await ask(page, "How does castling work?");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
}

async function findAccessibilityProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
}

async function openDrawer(page: Page) {
  await page.setViewportSize({ width: 375, height: 812 });
  await startChat(page);
  await menuButton(page).click();
  await expect(page.getByRole("button", { name: "Close chats" })).toBeFocused();
}

test("the chat list is a drawer below 900 px", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await expect(chatList(page)).toBeVisible();
  await expect(menuButton(page)).toBeHidden();

  await page.setViewportSize({ width: 899, height: 800 });
  await expect(chatList(page)).toBeHidden();
  await expect(menuButton(page)).toBeVisible();
});

test("keyboard focus stays inside the open drawer", async ({ page }) => {
  await openDrawer(page);
  for (let press = 0; press < 12; press++) {
    await page.keyboard.press("Tab");
    const isOutside = await page.evaluate(() => !!document.activeElement?.closest(".chat-main"));
    expect(isOutside).toBe(false);
  }
});

for (const [name, close] of Object.entries({
  Escape: (page: Page) => page.keyboard.press("Escape"),
  "the close button": (page: Page) => page.getByRole("button", { name: "Close chats" }).click(),
  "the dimmed area": (page: Page) => page.mouse.click(365, 400),
})) {
  test(`${name} closes the drawer and returns focus`, async ({ page }) => {
    await openDrawer(page);
    await close(page);
    await expect(chatList(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });
}

test("choosing a chat closes the drawer and moves focus to the conversation", async ({ page }) => {
  await openDrawer(page);
  await chatList(page).getByRole("button", { name: "How castling works" }).click();
  await expect(chatList(page)).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How castling works");
  await expect(page.getByRole("main")).toBeFocused();
});

test("starting a new chat from the drawer moves focus to the message box", async ({ page }) => {
  await openDrawer(page);
  await chatList(page).getByRole("button", { name: "Start new chat" }).click();
  await confirmNewChat(page);
  await expect(chatList(page)).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Your chess question" })).toBeFocused();
});

test("widening the window closes the drawer", async ({ page }) => {
  await openDrawer(page);
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(page.locator(".backdrop")).toHaveCount(0);
  await expect(page.locator(".chat-main")).not.toHaveAttribute("inert");
});

test("a new chat shows the Start screen without a header", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await startChat(page);
  await page.getByRole("button", { name: "Start new chat" }).click();
  await confirmNewChat(page);
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByText("You’re already in a new chat")).toBeVisible();
  await expect(page.getByRole("button", { name: /How castling works.*Read only/ })).toBeVisible();
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`pages fit at ${width} px with large enough controls`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/components", "/privacy"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready); // Our fonts change the sizes measured below.
      const { overflowPx, smallControls } = await page.evaluate(() => ({
        overflowPx: document.documentElement.scrollWidth - window.innerWidth,
        smallControls: [...document.querySelectorAll("button, a")]
          .map((control) => ({ box: control.getBoundingClientRect(), html: control.outerHTML }))
          .filter(({ box }) => box.width > 0 && (box.width < 44 || box.height < 44))
          .map(({ html }) => html),
      }));
      expect(overflowPx, path).toBeLessThanOrEqual(0);
      expect(smallControls, path).toEqual([]);
    }
  });
}

test("a very long title does not push the page sideways or cover the buttons", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startChat(page);
  const title = page.getByRole("heading", { level: 1 });
  await title.evaluate((heading) => (heading.textContent = "Zugzwang".repeat(20)));
  const titleBox = (await title.boundingBox())!;
  const newChat = page.getByRole("banner").getByRole("button", { name: "Start new chat" });
  const newChatBox = (await newChat.boundingBox())!;
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(newChatBox.x);
  expect(newChatBox.x + newChatBox.width).toBeLessThanOrEqual(320);
  expect(newChatBox.width).toBeGreaterThanOrEqual(44);
});

test("an answer and the new chat warning pass the accessibility checks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // Fading text has too little contrast.
  await startChat(page);
  expect(await findAccessibilityProblems(page)).toEqual([]);
  await page.getByRole("button", { name: "Start new chat" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await findAccessibilityProblems(page)).toEqual([]);
});

test("shared components pass the accessibility checks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // Fading text has too little contrast.
  for (const path of ["/", "/components", "/privacy", "/unavailable"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    expect(await findAccessibilityProblems(page)).toEqual([]);
  }
});

test("button feedback matches the design, and reduced motion removes it", async ({ page }) => {
  await page.goto("/components");
  const button = page.getByRole("button", { name: "Ask Chessmate" }).first();
  const colour = () => button.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await colour()).toBe("rgb(89, 40, 206)");
  await button.hover();
  await expect.poll(colour).toBe("rgb(70, 32, 167)");
  await page.mouse.down();
  await expect.poll(colour).toBe("rgb(56, 25, 132)");
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: "reduce" });
  const transition = await button.evaluate(
    (element) => getComputedStyle(element).transitionProperty,
  );
  expect(transition).toBe("none");
});

test("fonts come from our own site, and text stays readable without them", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("request", (request) => hosts.add(new URL(request.url()).host));
  await page.goto("/");
  // Waits, because fonts load only once the saved chats have loaded and there is text to show.
  // document.fonts.check() is not enough: it can say yes before our font has loaded.
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts].some(
          (font) =>
            font.family.includes("Inter") && font.weight === "600" && font.status === "loaded",
        ),
      ),
    )
    .toBe(true);
  expect([...hosts]).toEqual([new URL(page.url()).host]);

  await page.route("**/*.woff*", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
