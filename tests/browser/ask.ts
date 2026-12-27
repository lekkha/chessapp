import type { Page } from "@playwright/test";

/** Marks the main journeys, which GitHub also runs in Firefox and in WebKit, Safari's engine. */
export const EVERY_BROWSER = "@every-browser";

export const box = (page: Page) => page.getByRole("textbox", { name: "Your chess question" });

export async function ask(page: Page, question: string) {
  await box(page).fill(question);
  await page.keyboard.press("Enter");
}

export async function confirmNewChat(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Start new chat" }).click();
}
