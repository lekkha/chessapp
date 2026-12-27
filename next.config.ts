import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The server route reads this file, so Vercel must publish it too.
  outputFileTracingIncludes: { "/api/chat": ["./content/chess-rules.md"] },
  poweredByHeader: false,
  agentRules: false, // Keeps its general advice out of AGENTS.md. Upgrade reminders are separate.
};

export default nextConfig;
