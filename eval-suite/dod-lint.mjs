#!/usr/bin/env node
/**
 * dod-lint.mjs -- the DETERMINISTIC measurability gate for a per-epic Definition of Done.
 *
 * Move 1 of plans/2026-06-12-outcome-loop-build-plan.html. The factory's per-story loops are
 * excellent at single-story granularity, but the product only exists at the WHOLE-EPIC altitude,
 * where there was no target. The DoD (`dod.yaml`, template at .claude/epic-dod.template.yaml) is
 * that target; THIS linter is the gate that keeps it falsifiable: finalization is blocked unless
 * EVERY criterion has a resolvable `check`. No crisp measure -> no run.
 *
 * THE ESCAPE HATCH (so taste stays expressible, never UNMEASURED): a fuzzy/aesthetic criterion is
 * legal IFF it names a `kind: evaluator` rubric -- an LLM-judge (the outcome-evaluator agent) owns
 * it. "Feels cohesive" is allowed only when a judge is assigned to it.
 *
 * Usage:
 *   node eval-suite/dod-lint.mjs path/to/dod.yaml        # exit 0 = pass, 1 = errors, 2 = bad usage
 *   node eval-suite/dod-lint.mjs --json path/to/dod.yaml # machine-readable result on stdout
 *
 * Zero dependencies (the eval-suite is pure Node). It ships its own scoped YAML reader tuned to the
 * constrained DoD schema -- not a general YAML parser; it understands exactly the constructs the
 * template uses (block mappings, block sequences, compact sequences-of-maps, `>`/`|` block scalars,
 * quoted/plain scalars, inline comments).
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseYaml } from "./lib/yaml.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// ───────────────────────── ref resolution ─────────────────────────
// A `kind: machine` check's ref must resolve to a real test, so a criterion can't claim a machine
// owner that doesn't exist. Accepted forms:
//   "prototype/e2e/x.spec.ts"        a file path (optionally suffixed "::<test title>")
//   "prototype/src/.../x.test.tsx"   a vitest file
//   "journey:J1"                     a journey id declared in this DoD's `journeys`
function resolveMachineRef(ref, journeyIds) {
  if (typeof ref !== "string" || ref.trim() === "") return { ok: false, why: "missing ref" };
  const r = ref.trim();
  if (r.startsWith("journey:")) {
    const id = r.slice("journey:".length).trim();
    return journeyIds.has(id)
      ? { ok: true }
      : { ok: false, why: `journey '${id}' is not declared in journeys[]` };
  }
  const filePart = r.split("::")[0].trim();
  const abs = resolve(REPO_ROOT, filePart);
  return existsSync(abs) ? { ok: true } : { ok: false, why: `test file not found: ${filePart}` };
}

// ───────────────────────── lint ─────────────────────────
function lint(dod) {
  const errors = [];
  const warnings = [];
  const PLACEHOLDER = /REPLACE ME/i;

  const requireStr = (key) => {
    const v = dod[key];
    if (typeof v !== "string" || v.trim() === "") errors.push(`top-level '${key}' is missing or empty`);
    else if (PLACEHOLDER.test(v)) errors.push(`top-level '${key}' still contains a 'REPLACE ME' placeholder`);
  };
  requireStr("outcome");
  requireStr("cohesion_bar");

  // journeys
  const journeyIds = new Set();
  const journeys = dod.journeys;
  if (!Array.isArray(journeys) || journeys.length === 0) {
    errors.push("'journeys' is missing or empty — name at least one end-to-end path that must pass");
  } else {
    journeys.forEach((j, n) => {
      const where = `journeys[${n}]`;
      if (j && typeof j === "object" && j.id) journeyIds.add(String(j.id).trim());
      else errors.push(`${where} has no 'id'`);
      if (!j || !j.spec || PLACEHOLDER.test(String(j.spec))) {
        errors.push(`${where} (${j && j.id ? j.id : "?"}) has no 'spec' (a Playwright spec path)`);
      } else {
        const abs = resolve(REPO_ROOT, String(j.spec).split("::")[0].trim());
        if (!existsSync(abs)) errors.push(`${where} (${j.id}) spec not found on disk: ${j.spec}`);
      }
    });
  }

  for (const key of ["done_looks_like", "non_goals"]) {
    if (!Array.isArray(dod[key]) || dod[key].length === 0) warnings.push(`'${key}' is empty — recommended for a complete DoD`);
  }

  // criteria — THE GATE
  const criteria = dod.criteria;
  if (!Array.isArray(criteria) || criteria.length === 0) {
    errors.push("'criteria' is missing or empty — the DoD has no gate");
  } else {
    criteria.forEach((c, n) => {
      const id = (c && c.id) ? String(c.id).trim() : `#${n}`;
      const where = `criteria[${id}]`;
      if (!c || typeof c !== "object") { errors.push(`${where} is not a mapping`); return; }
      if (!c.statement || PLACEHOLDER.test(String(c.statement))) errors.push(`${where} has no real 'statement'`);

      const check = c.check;
      if (!check || typeof check !== "object") {
        errors.push(`${where} has NO 'check' — a criterion with no falsifiable check is exactly what the gate rejects (give it kind: machine with a test ref, or kind: evaluator with a rubric)`);
        return;
      }
      const kind = check.kind ? String(check.kind).trim() : "";
      if (kind !== "machine" && kind !== "evaluator") {
        errors.push(`${where}.check.kind is '${kind || "(missing)"}' — must be 'machine' (a test owns it) or 'evaluator' (an LLM-judge owns it)`);
        return;
      }
      if (kind === "machine") {
        const res = resolveMachineRef(check.ref, journeyIds);
        if (!res.ok) errors.push(`${where}.check is kind:machine but ${res.why} — a machine check must point at a real test`);
      } else {
        // evaluator — the escape hatch: REQUIRES a named rubric ref (else taste is unmeasured).
        if (!check.ref || PLACEHOLDER.test(String(check.ref)) || String(check.ref).trim() === "") {
          errors.push(`${where}.check is kind:evaluator but names no rubric 'ref' — taste is legal ONLY when a named LLM-judge rubric owns it`);
        }
        if (!check.threshold || String(check.threshold).trim() === "") {
          warnings.push(`${where}.check (evaluator) has no 'threshold' — recommended so the judge has a bar to clear`);
        }
      }
    });
  }

  return { errors, warnings, counts: { journeys: journeyIds.size, criteria: Array.isArray(criteria) ? criteria.length : 0 } };
}

// ───────────────────────── main ─────────────────────────
const argv = process.argv.slice(2);
const asJson = argv.includes("--json");
const file = argv.find((a) => !a.startsWith("--"));

if (!file) {
  console.error("usage: node eval-suite/dod-lint.mjs [--json] <path/to/dod.yaml>");
  process.exit(2);
}
const path = resolve(process.cwd(), file);
if (!existsSync(path)) {
  console.error(`dod-lint: file not found: ${file}`);
  process.exit(2);
}

let dod;
try {
  dod = parseYaml(readFileSync(path, "utf8"));
} catch (e) {
  console.error(`dod-lint: could not parse ${file}: ${e.message}`);
  process.exit(1);
}

const { errors, warnings, counts } = lint(dod);

if (asJson) {
  console.log(JSON.stringify({ file, ok: errors.length === 0, errors, warnings, counts }, null, 2));
  process.exit(errors.length === 0 ? 0 : 1);
}

console.log(`dod-lint: ${file}`);
console.log(`  journeys: ${counts.journeys}   criteria: ${counts.criteria}`);
if (warnings.length) {
  console.log(`\n  warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`    ! ${w}`);
}
if (errors.length) {
  console.log(`\n  ERRORS (${errors.length}) — finalization blocked:`);
  for (const e of errors) console.log(`    x ${e}`);
  console.log(`\nFAIL — no crisp measure, no run. Fix the criteria above (or assign an evaluator rubric to a taste-y one).`);
  process.exit(1);
}
console.log(`\nDoD OK — every criterion has a resolvable check. Cleared for kickoff/epic-eval.`);
process.exit(0);
