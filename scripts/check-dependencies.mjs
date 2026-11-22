import { spawnSync } from "node:child_process";

const modeArg = process.argv.find((arg) => arg.startsWith("--mode="));
const mode = modeArg ? modeArg.slice("--mode=".length) : "full";

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("node", ["./scripts/check-lockfile.mjs"]);
run("pnpm", ["exec", "knip", "--no-progress"]);

if (mode === "full" || mode === "ci") {
  run("pnpm", ["audit", "--audit-level", "high"]);
}

if (mode === "full") {
  run("pnpm", ["outdated"]);
}
