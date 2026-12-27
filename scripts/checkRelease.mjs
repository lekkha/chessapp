// SCRUM-35: fails if a live build contains test replies, sample chats or example links.
// Run it with: npm run check:release
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BUILD_FOLDERS = [".next/server", ".next/static"];
const NOT_FOR_USERS = [
  { words: "example.org", source: "src/server/testServices.ts" },
  { words: "Test failure", source: "src/server/testServices.ts" },
  { words: "It helps you tuck your king away safely", source: "src/server/testServices.ts" },
  { words: "What en passant means", source: "src/ui/chats/sampleChats.ts" },
  { words: "component-row", source: "src/app/components/ComponentPage.tsx" },
];

for (const { words, source } of NOT_FOR_USERS) {
  // Otherwise new wording in the source would make this check pass without checking anything.
  if (!readFileSync(source, "utf8").includes(words)) {
    throw new Error(`"${words}" is no longer in ${source}. Update scripts/checkRelease.mjs.`);
  }
}

const files = BUILD_FOLDERS.flatMap((folder) => {
  if (!existsSync(folder)) throw new Error(`${folder} is missing. Run "npm run build" first.`);
  return readdirSync(folder, { recursive: true, withFileTypes: true });
}).filter((entry) => entry.isFile() && /\.(js|html|rsc|json)$/.test(entry.name));

const problems = files.flatMap(({ parentPath, name }) => {
  const text = readFileSync(join(parentPath, name), "utf8");
  return NOT_FOR_USERS.filter(({ words }) => text.includes(words)).map(
    ({ words }) => `"${words}" in ${join(parentPath, name)}`,
  );
});

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`The live build is clean (${files.length} files checked).`);
