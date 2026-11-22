import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const packageJson = JSON.parse(
  readFileSync(resolve(root, "package.json"), "utf8"),
);
const lockfile = readFileSync(resolve(root, "pnpm-lock.yaml"), "utf8");

function extractRootBlock(content, sectionName) {
  const lines = content.split("\n");
  const startIndex = lines.indexOf(`    ${sectionName}:`);
  if (startIndex === -1) return new Map();

  const entries = new Map();
  let currentName = null;

  for (let index = startIndex + 1; index < lines.length; index++) {
    const line = lines[index];
    if (line.startsWith("    ") && !line.startsWith("      ")) break;

    const depMatch = line.match(/^ {6}(?:'([^']+)'|([^:]+)):$/);
    if (depMatch) {
      currentName = depMatch[1] ?? depMatch[2];
      continue;
    }

    const specifierMatch = line.match(/^ {8}specifier: (.+)$/);
    if (specifierMatch && currentName) {
      entries.set(currentName, specifierMatch[1]);
    }
  }

  return entries;
}

const sections = [
  ["dependencies", packageJson.dependencies ?? {}],
  ["devDependencies", packageJson.devDependencies ?? {}],
];

const mismatches = [];

for (const [sectionName, expectedDeps] of sections) {
  const lockEntries = extractRootBlock(lockfile, sectionName);
  const expectedNames = Object.keys(expectedDeps).sort();
  const actualNames = [...lockEntries.keys()].sort();

  for (const name of expectedNames) {
    if (!lockEntries.has(name)) {
      mismatches.push(
        `${sectionName}: missing "${name}" in pnpm-lock.yaml importer block`,
      );
      continue;
    }

    const actualSpecifier = lockEntries.get(name);
    const expectedSpecifier = expectedDeps[name];
    if (actualSpecifier !== expectedSpecifier) {
      mismatches.push(
        `${sectionName}: "${name}" specifier mismatch (package.json=${expectedSpecifier}, pnpm-lock.yaml=${actualSpecifier})`,
      );
    }
  }

  for (const name of actualNames) {
    if (!(name in expectedDeps)) {
      mismatches.push(
        `${sectionName}: extra "${name}" present in pnpm-lock.yaml importer block`,
      );
    }
  }
}

if (mismatches.length > 0) {
  console.error("Lockfile drift detected:");
  for (const mismatch of mismatches) {
    console.error(`- ${mismatch}`);
  }
  process.exit(1);
}
