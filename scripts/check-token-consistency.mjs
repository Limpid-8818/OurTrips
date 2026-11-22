#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const cssText = readFileSync(
  resolve(root, "src/client/styles/tokens.css"),
  "utf-8",
);
const designText = readFileSync(resolve(root, "DESIGN.md"), "utf-8");

function normalizeValue(val) {
  return val
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();
}

function parseCssThemeVariables(css, selectorPattern) {
  const match = css.match(selectorPattern);
  if (!match) return new Map();
  const block = match[1];
  const vars = new Map();
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars.set(m[1], normalizeValue(m[2]));
  }
  return vars;
}

function parseDesignTable(md, sectionHeading) {
  const escaped = sectionHeading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `###\\s+${escaped}\\s*\\n([\\s\\S]*?)(?=\\n###|\\n##|$)`,
  );
  const match = md.match(pattern);
  if (!match) return new Map();

  const vars = new Map();
  for (const line of match[1].split("\n")) {
    const m = line.match(/^\|\s*`(--[\w-]+)`\s*\|\s*`([^`]+)`\s*\|/);
    if (m) vars.set(m[1], normalizeValue(m[2]));
  }
  return vars;
}

const cssLight = parseCssThemeVariables(cssText, /:root\s*\{([^}]+)\}/);
const cssDark = parseCssThemeVariables(
  cssText,
  /:root\[data-scheme="dark"\]\s*\{([^}]+)\}/,
);

const mdLight = parseDesignTable(designText, "Light Theme (`:root`)");
const mdDark = parseDesignTable(
  designText,
  'Dark Theme (`:root[data-scheme="dark"]`)',
);

const errors = [];

function compare(label, cssVars, mdVars) {
  for (const [token, cssVal] of cssVars) {
    if (!mdVars.has(token)) {
      errors.push(
        `${label}: ${token} exists in tokens.css (${cssVal}) but is missing in DESIGN.md`,
      );
    } else if (mdVars.get(token) !== cssVal) {
      errors.push(
        `${label}: ${token} value mismatch — tokens.css has "${cssVal}", DESIGN.md has "${mdVars.get(token)}"`,
      );
    }
  }
  for (const [token, mdVal] of mdVars) {
    if (!cssVars.has(token)) {
      errors.push(
        `${label}: ${token} exists in DESIGN.md (${mdVal}) but is missing in tokens.css`,
      );
    }
  }
}

compare("Light theme", cssLight, mdLight);
compare("Dark theme", cssDark, mdDark);

if (errors.length > 0) {
  console.error("Token consistency check failed:\n");
  for (const e of errors) console.error(`  - ${e}`);
  console.error(
    "\nPlease update DESIGN.md or src/client/styles/tokens.css so both stay in sync.",
  );
  process.exit(1);
} else {
  console.log("Token consistency check passed.");
}
