#!/usr/bin/env node
/**
 * SubagentStop / Stop hook — advisory typecheck nudge.
 * If prototype TypeScript files changed in the working tree, runs a fast
 * `tsc --noEmit` and, on failure, surfaces a nudge (does NOT hard-block).
 * Quick-exits when there are no prototype TS changes, to stay cheap.
 */
const { execSync } = require("child_process");

function sh(cmd, opts = {}) {
  return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], ...opts });
}

let changed = [];
try {
  changed = sh("git status --porcelain")
    .split("\n")
    .map((l) => l.slice(3).trim())
    .filter((f) => /[\\/]prototype[\\/].*\.(ts|tsx)$/.test(f));
} catch (_) {
  process.exit(0);
}
if (changed.length === 0) process.exit(0);

let errors = "";
try {
  sh("npx --no-install tsc --noEmit -p prototype/tsconfig.json", { timeout: 120000 });
} catch (e) {
  errors = (e.stdout || "").toString().split("\n").slice(0, 12).join("\n");
}

if (errors) {
  const out = {
    hookSpecificOutput: {
      hookEventName: "Stop",
      additionalContext:
        "typecheck-on-stop: `tsc --noEmit` reports errors in changed prototype files — fix before declaring done:\n" +
        errors,
    },
  };
  process.stdout.write(JSON.stringify(out));
}
process.exit(0);
