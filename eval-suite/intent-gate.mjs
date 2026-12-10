#!/usr/bin/env node
/**
 * intent-gate.mjs -- the DETERMINISTIC "gates encode intent" sensor (Wave-3 P5 / post-mortem Move 5).
 *
 * The post-mortem's root cause: per-story tests encoded a SATURABLE PROXY (box-model conformance)
 * instead of the real intent, so the proxy hit 100% (Goodhart) while the product drifted. Move 5's
 * fix: every story's test must assert a BEHAVIORAL outcome (a user-meaningful interaction / a journey)
 * + VISUAL coherence (theme-aware, full-page), with box-model conformance DEMOTED to a *secondary*
 * check. This linter is the falsifiable floor that catches a regression to proxy-only gates:
 *
 *   - FLAG (error)   a test file that asserts ONLY box-model/computed-style conformance with NO
 *                    behavioral assertion -- the exact Goodhart shape the post-mortem found.
 *   - WARN           a test file with behavioral assertions but NO visual-coherence assertion
 *                    (theme-aware / full-page) -- incomplete on the visual axis, not a hard fail.
 *   - OK             a test file that asserts behavior (box-model conformance alongside is fine and
 *                    encouraged -- it is legal as a *secondary* check, never the *only* check).
 *
 * It classifies by CONTENT (which assertions the file makes), not just filename, so a
 * `*.conformance.test.tsx` that also drives a real interaction passes, and a behaviorally-named file
 * that only asserts padding is flagged.
 *
 * Usage:
 *   node eval-suite/intent-gate.mjs <file...>            # scan the named test files
 *   node eval-suite/intent-gate.mjs --changed            # scan test files changed vs origin/main
 *   node eval-suite/intent-gate.mjs --json <file...>     # machine-readable result on stdout
 *   exit 0 = clean (no proxy-only files), 1 = >=1 proxy-only file flagged, 2 = bad usage
 *
 * Zero dependencies (pure Node, like dod-lint.mjs). It is a SENSOR -> the build-with-tests gate and
 * the outcome-evaluator consume it; a flag routes back to the build thread to add the missing
 * behavioral/visual assertion (sensor -> actuator), it does not silently pass.
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";

// ───────────────────────── intent signals ─────────────────────────
// BEHAVIORAL: the test drives or asserts a user-meaningful outcome (an interaction, navigation,
// content, or accessible state) -- not merely the rendered box-model.
const BEHAVIORAL = [
  /\buserEvent\b/, /\bfireEvent\b/,
  /\.(click|type|fill|press|selectOption|check|uncheck|hover|drag|tab)\s*\(/,
  /getByRole\(\s*['"`](button|link|tab|menuitem|checkbox|radio|textbox|combobox|switch|option|dialog|navigation)\b/,
  /\b(findByText|getByText|queryAllByText|getAllByText|toHaveTextContent)\b/,
  /\b(toBeVisible|toBeInTheDocument|toBeChecked|toBeDisabled|toBeEnabled|toHaveValue|toHaveAttribute|toHaveFocus|toHaveAccessibleName)\b/,
  /\bpage\.(goto|click|fill|getByRole|getByText|locator|waitFor)\b/,
  /\b(waitFor|findBy[A-Z])\w*/,
  /\btoHaveBeenCalled\w*/,
  /journey:/,
];
// VISUAL COHERENCE: the test exercises the whole-product visual axis -- theme-awareness (both themes),
// a full-page themed render, or a screenshot -- the axis P1c added (theme-aware + full-page).
const VISUAL = [
  /data-theme/, /rede:theme/, /\bsetTheme\b/, /data-ds-root/,
  /\[\s*['"`]dark['"`]\s*,\s*['"`]light['"`]\s*\]/, /\bboth[-_ ]?themes?\b/i,
  /toHaveScreenshot|takeScreenshot|\.screenshot\(/,
];
// PROXY / BOX-MODEL: computed-style conformance -- the saturable measure. Legal as a SECONDARY check;
// a FLAG only when it is the file's ONLY kind of assertion.
const PROXY = [
  /\bgetComputedStyle\b/, /\btoHaveStyle\b/,
  /\.style\.(padding|margin|gap|rowGap|columnGap|borderRadius|fontSize|lineHeight|width|height|color)\b/,
  /\b(padding|margin|gap|rowGap|columnGap|borderRadius|fontSize|lineHeight)\b[^\n]*\b(px|rem|toBe|toEqual|toBeCloseTo)\b/,
];

const anyMatch = (text, pats) => pats.some((re) => re.test(text));

function classify(file, text) {
  const hasBehavioral = anyMatch(text, BEHAVIORAL);
  const hasVisual = anyMatch(text, VISUAL);
  const hasProxy = anyMatch(text, PROXY) || /\.conformance\.test\./.test(file);
  let verdict;
  if (hasProxy && !hasBehavioral) verdict = "proxy-only"; // FLAG -- the Goodhart shape
  else if (hasBehavioral && !hasVisual) verdict = "behavioral-no-visual"; // WARN
  else if (hasBehavioral) verdict = "ok"; // behavioral (+/- visual +/- proxy) -- intent encoded
  else verdict = "no-intent-signal"; // neither behavioral nor proxy -- can't tell; treat as warn
  return { file, verdict, hasBehavioral, hasVisual, hasProxy };
}

// ───────────────────────── inputs ─────────────────────────
const argv = process.argv.slice(2);
const asJson = argv.includes("--json");
const changed = argv.includes("--changed");
let files = argv.filter((a) => !a.startsWith("--"));

const TESTFILE = /\.(test|spec)\.(c|m)?[jt]sx?$/;

if (changed) {
  try {
    const base = "origin/main";
    const out = execSync(`git diff --name-only ${base}...HEAD`, { encoding: "utf8" });
    files = out.split("\n").map((s) => s.trim()).filter((f) => f && TESTFILE.test(f) && existsSync(f));
  } catch (e) {
    console.error(`intent-gate: could not derive changed files from git: ${e.message}`);
    process.exit(2);
  }
}

if (files.length === 0) {
  if (changed) {
    // No test files changed -> nothing to gate. Clean (the story may be data-layer only; verify owns that).
    if (asJson) console.log(JSON.stringify({ ok: true, flagged: [], warned: [], scanned: 0, note: "no changed test files" }, null, 2));
    else console.log("intent-gate: no changed test files to scan — clean.");
    process.exit(0);
  }
  console.error("usage: node eval-suite/intent-gate.mjs [--json] [--changed] <test-file...>");
  process.exit(2);
}

const results = [];
for (const f of files) {
  const abs = resolve(process.cwd(), f);
  if (!existsSync(abs) || !statSync(abs).isFile()) { console.error(`intent-gate: not a file: ${f}`); process.exit(2); }
  results.push(classify(f, readFileSync(abs, "utf8")));
}

const flagged = results.filter((r) => r.verdict === "proxy-only");
const warned = results.filter((r) => r.verdict === "behavioral-no-visual" || r.verdict === "no-intent-signal");
const ok = flagged.length === 0;

if (asJson) {
  console.log(JSON.stringify({ ok, scanned: results.length, flagged, warned, results }, null, 2));
  process.exit(ok ? 0 : 1);
}

console.log(`intent-gate: scanned ${results.length} test file(s)`);
for (const r of results) {
  const tag = r.verdict === "proxy-only" ? "x FLAG " : r.verdict === "ok" ? "  ok   " : "  warn ";
  console.log(`  ${tag} ${r.file}  [behavioral:${r.hasBehavioral?"Y":"-"} visual:${r.hasVisual?"Y":"-"} box-model:${r.hasProxy?"Y":"-"}]  ${r.verdict}`);
}
if (warned.length) {
  console.log(`\n  warnings (${warned.length}) — encode the missing axis where it matters:`);
  for (const w of warned) {
    const why = w.verdict === "behavioral-no-visual"
      ? "asserts behavior but no visual-coherence (theme-aware / full-page) check — add the visual axis"
      : "no behavioral OR box-model assertion detected — confirm this test asserts a real outcome";
    console.log(`    ! ${w.file}: ${why}`);
  }
}
if (flagged.length) {
  console.log(`\n  FLAGGED (${flagged.length}) — PROXY-ONLY gate (box-model conformance with NO behavioral assertion):`);
  for (const f of flagged) console.log(`    x ${f.file}`);
  console.log(`\nFAIL — this is the saturable proxy the post-mortem caught (Goodhart). Box-model conformance is a`);
  console.log(`SECONDARY check, never the only one. Add a behavioral assertion (a user interaction / a journey)`);
  console.log(`and a visual-coherence assertion (theme-aware, full-page); keep the box-model check alongside.`);
  process.exit(1);
}
console.log(`\nintent-gate OK — every scanned test encodes a behavioral outcome; no proxy-only gate.`);
process.exit(0);
