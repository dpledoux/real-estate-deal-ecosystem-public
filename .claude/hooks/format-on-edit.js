#!/usr/bin/env node
/**
 * PostToolUse(Edit|Write) hook — best-effort formatter.
 * Runs prettier on the just-edited prototype source file.
 * Never fails the tool: any error exits 0 silently.
 *
 * Reads the tool-call JSON on stdin (expects tool_input.file_path).
 */
const { execSync } = require("child_process");

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let fp = "";
  try {
    const d = JSON.parse(raw || "{}");
    fp = (d.tool_input && d.tool_input.file_path) || d.file_path || "";
  } catch (_) {}

  if (!fp || !/\.(ts|tsx|js|jsx|css|json|md)$/.test(fp)) process.exit(0);
  // Only format files inside the prototype app.
  if (!/[\\/]prototype[\\/]/.test(fp)) process.exit(0);

  try {
    execSync(`npx --no-install prettier --write "${fp}"`, {
      cwd: process.cwd(),
      stdio: "ignore",
      timeout: 20000,
    });
  } catch (_) {
    // prettier not installed or failed — never block the edit.
  }
  process.exit(0);
});
