import type { NextConfig } from "next";

const { NODE_ENV, TEST_SCENARIOS = "off" } = process.env;
const isLiveBuild = NODE_ENV === "production" && TEST_SCENARIOS !== "on";

const nextConfig: NextConfig = {
  // The server route reads this file, so Vercel must publish it too.
  outputFileTracingIncludes: { "/api/chat": ["./content/chess-rules.md"] },
  // Fixed when the app is built, so that a live build leaves out the test replies.
  env: { TEST_SCENARIOS },
  pageExtensions: isLiveBuild ? ["tsx", "ts"] : ["dev.tsx", "tsx", "ts"],
  poweredByHeader: false,
  agentRules: false, // Keeps its general advice out of AGENTS.md. Upgrade reminders are separate.
};

export default nextConfig;
