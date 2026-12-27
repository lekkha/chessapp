import { defineConfig } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  workers: 4,
  use: { baseURL: `http://localhost:${PORT}`, locale: "en-GB" },
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { TEST_SCENARIOS: "on" },
    timeout: 180_000,
  },
});
