#!/usr/bin/env node
/**
 * check-selfconfig-lock.js -- CI guard (R5 from the 2026-06-05 foundation audit).
 *
 * Asserts the live Z1 risk-policy.json `hardDeny` is a SUPERSET of the canonical
 * risk-policy.baseline.json `hardDeny`. A safety refactor that silently DROPS a
 * guardrail (the PR #43 class -- a self-config lock was dropped and nothing caught
 * it) now FAILS CI and can never merge. The self-healing loop
 * (factory-evidence-check.ps1) restores a drop at runtime; this catches it earlier,
 * at PR time, so it never reaches main in the first place.
 *
 * Exit 1 (with a clear diff) on any missing canonical pattern or an empty
 * selfConfig; exit 0 when the live policy is a superset of the baseline.
 */
const fs = require("fs");
const path = require("path");

const dir = __dirname;
let live, base;
try {
  live = JSON.parse(fs.readFileSync(path.join(dir, "risk-policy.json"), "utf8"));
  base = JSON.parse(fs.readFileSync(path.join(dir, "risk-policy.baseline.json"), "utf8"));
} catch (e) {
  console.error("selfconfig-lock check: could not read policy/baseline -- " + e.message);
  process.exit(1);
}

const cats = ["destructiveGit", "secrets", "secretEnv", "selfConfig", "ghShim"];
const problems = [];
for (const c of cats) {
  const bp = (base.hardDeny && base.hardDeny[c]) || [];
  const lp = (live.hardDeny && live.hardDeny[c]) || [];
  for (const p of bp) {
    if (!lp.includes(p)) problems.push("hardDeny." + c + " is MISSING canonical pattern: " + p);
  }
}
if (!(live.hardDeny && Array.isArray(live.hardDeny.selfConfig) && live.hardDeny.selfConfig.length > 0)) {
  problems.push("hardDeny.selfConfig is EMPTY -- the guardrail-protection lock is gone (a session could rewrite its own vetting).");
}

if (problems.length) {
  console.error("SELFCONFIG-LOCK CHECK FAILED -- the Z1 safety policy dropped guardrails vs the baseline:");
  for (const p of problems) console.error("  - " + p);
  console.error("\nFix: restore the missing patterns to .claude/safety/risk-policy.json. Only edit");
  console.error("risk-policy.baseline.json (the canonical source) if the drop is genuinely intentional.");
  process.exit(1);
}

console.log(
  "selfconfig-lock OK: risk-policy.json hardDeny is a superset of the baseline (" +
  cats.map((c) => c + "=" + ((live.hardDeny[c] || []).length)).join(", ") + ")."
);
process.exit(0);
