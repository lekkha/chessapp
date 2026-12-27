import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

const forbid = (folders, message) => ({
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        { group: folders.flatMap((folder) => [`@/${folder}/*`, `**/../${folder}/*`]), message },
      ],
    },
  ],
});

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["src/ui/**"],
    rules: forbid(["server", "app"], "Browser code must not use server code or pages."),
  },
  {
    files: ["src/chess/**"],
    rules: forbid(["server", "app", "ui"], "Chess logic may use only shared code."),
  },
  {
    files: ["src/shared/**"],
    rules: forbid(
      ["server", "app", "ui", "chess"],
      "Shared code must not depend on other folders.",
    ),
  },
  {
    files: ["src/server/**"],
    rules: forbid(["app", "ui"], "Server code must not use the interface."),
  },
  globalIgnores([
    ".next/**",
    "public/engine/**",
    "next-env.d.ts",
    "designs/**",
    "coverage/**",
    "test-results/**",
  ]),
]);
