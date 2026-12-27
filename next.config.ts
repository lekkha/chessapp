import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false, // Keeps its general advice out of AGENTS.md. Upgrade reminders are separate.
};

export default nextConfig;
