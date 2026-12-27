import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** Checks the page against WCAG AA, including contrast. */
export async function findAccessibilityProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
}
