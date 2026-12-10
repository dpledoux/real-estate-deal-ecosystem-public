#!/usr/bin/env node
/**
 * PreToolUse(Bash) hook — deterministic secret gate.
 * Blocks any `git commit` whose staged files include secrets
 * (.env, *.key, *.pem, secrets.json). Cannot be bypassed by the model.
 *
 * Reads the tool-call JSON on stdin, emits a PreToolUse decision JSON.
 */
const { execSync } = require("child_process");

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let cmd = "";
  try {
    const d = JSON.parse(raw || "{}");
    cmd = (d.tool_input && d.tool_input.command) || d.command || "";
  } catch (_) {}

  const allow = () => process.exit(0); // no output = allow

  // Only police git commits.
  if (!/\bgit\b[^|&]*\bcommit\b/.test(cmd)) return allow();

  let staged = [];
  try {
    staged = execSync("git diff --cached --name-only", { encoding: "utf8" })
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch (_) {
    return allow(); // not a git repo / nothing staged
  }

  const SECRET = /(^|\/)\.env(\.|$)|\.(key|pem|p12|pfx)$|(^|\/)secrets\.json$|(^|\/)id_rsa$/i;
  const offenders = staged.filter((f) => SECRET.test(f));
  if (offenders.length === 0) return allow();

  const out = {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason:
        "block-secrets hook: refusing commit — staged files look like secrets: " +
        offenders.join(", ") +
        ". Unstage them (git restore --staged <file>) and add to .gitignore.",
    },
  };
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
});
