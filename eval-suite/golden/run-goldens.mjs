#!/usr/bin/env node
/**
 * run-goldens.mjs -- the offline calibration suite for run-evals.mjs.
 *
 * Per the factory-evals flywheel ("when an online example fails, pull it into the
 * offline golden set"). These six goldens (g1-g6) are the 2026-06-12 paired-evals
 * findings: on that cohort the *stories passed but the scorer failed*, so each
 * golden is a JUDGE-calibration fixture (real on-disk diff lines + the human label).
 * This runner feeds each fixture through the PURE `scoreChange()` and asserts the
 * scorer's per-scenario verdict matches the human's. It is the gate that proves
 * "scorer ~= human label set" -- the prerequisite (validated TPR AND TNR) before
 * run-evals.mjs is ever wired into auto-merge (B8).
 *
 * Usage:  node eval-suite/golden/run-goldens.mjs
 * Exits 1 on ANY mismatch (a real regression check); 0 when all goldens reproduce.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scoreChange } from "../run-evals.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = readdirSync(here)
  .filter((f) => /^g\d.*\.json$/.test(f))
  .sort();

let mismatched = 0;
console.log(`golden calibration suite -- ${fixtures.length} fixtures\n`);

for (const fn of fixtures) {
  const g = JSON.parse(readFileSync(join(here, fn), "utf8"));
  const { results } = scoreChange({ files: g.files || [], addedByFile: g.addedByFile || [] });
  const problems = [];
  for (const [scenario, want] of Object.entries(g.expect)) {
    const r = results[scenario] || { applies: false, pass: null, why: "unknown scenario" };
    const got = !r.applies ? "SKIP" : r.pass ? "PASS" : "FAIL";
    if (got !== want) problems.push(`${scenario}: want ${want}, got ${got} (${r.why})`);
  }
  if (problems.length) {
    mismatched++;
    console.log(`  MISMATCH  ${g.name}  [${g.label}]`);
    for (const p of problems) console.log(`            - ${p}`);
  } else {
    console.log(`  OK        ${g.name}  [${g.label}]`);
  }
}

const ok = fixtures.length - mismatched;
console.log(`\n${ok}/${fixtures.length} goldens reproduce the human label set`);
process.exit(mismatched ? 1 : 0);
