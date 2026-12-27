import { expect, test } from "@playwright/test";

const data = { type: "message", message: "How does castling work?", context: [], needsTitle: true };

test("the live route answers in the shared format", async ({ request }) => {
  const response = await request.post("/api/chat", { data });
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    type: "rulesAnswer",
    article: { number: "3.8.2" },
  });
});

test("a test can choose a failure", async ({ request }) => {
  const headers = { "x-test-scenario": "freeLimitReached" };
  const response = await request.post("/api/chat", { data, headers });
  expect(await response.json()).toMatchObject({ error: { code: "freeLimitReached" } });
});

test("a visitor from France sees only the message, and cannot reach the AI", async ({
  page,
  request,
}) => {
  const headers = { "x-vercel-ip-country": "FR" };
  await page.setExtraHTTPHeaders(headers);
  await page.goto("/");
  await expect(page.getByRole("heading")).toHaveText(
    "Chessmate isn’t available in your country yet.",
  );
  await expect(page.getByRole("button")).toHaveCount(0);
  expect((await request.post("/api/chat", { data, headers })).status()).toBe(451);
});
