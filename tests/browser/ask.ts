import type { Page } from "@playwright/test";

export async function ask(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Your chess question" }).fill(question);
  await page.keyboard.press("Enter");
}
