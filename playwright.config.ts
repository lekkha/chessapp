import { defineConfig } from "@playwright/test";

const PORT = 3100;

/** GitHub also tries the main journeys in these. Locally, they need an extra download. */
const OTHER_BROWSERS = [
  { name: "firefox", use: { browserName: "firefox" }, grep: /@every-browser/ },
  { name: "webkit", use: { browserName: "webkit" }, grep: /@every-browser/ }, // Safari's engine
] as const;

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  workers: 4,
  use: { baseURL: `http://localhost:${PORT}`, locale: "en-GB" },
  expect: { timeout: 15_000 }, // Stockfish is slow while several tests use it at once.
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    ...(process.env.CI ? OTHER_BROWSERS : []),
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { TEST_SCENARIOS: "on" },
    timeout: 180_000,
  },
});
