#!/usr/bin/env node
/**
 * run-model-eval.mjs -- the opus-vs-sonnet BUILDER A/B (Track 3 of the token-efficiency work).
 *
 * Complements run-evals.mjs (which scores a merge's CORRECTNESS) by measuring the COST axis
 * the factory-evals skill's "interface-cost evals" section calls for: for the simple
 * DS-conformance issue class, does the acceptance-criterion pass-rate HOLD at `sonnet`
 * instead of `opus`, at materially lower cost? Opus is ~95% of effective spend (Track 2's
 * cost report), and the builders are all opus by policy -- CLAUDE.md says whether a simple
 * issue can drop to a cheaper model is an EVALS question, not a flip. This runs that eval.
 *
 * Harness-isolation: per scenario the ONLY variable is the builder --model. Same brief,
 * same base commit, same deterministic scorer (the committed conformance test). The skill
 * warns the same model varies ~22% by scaffold, so isolation is mandatory.
 *
 * Usage:
 *   node eval-suite/run-model-eval.mjs                  # DRY-RUN: prints the run matrix, spends NO tokens
 *   node eval-suite/run-model-eval.mjs --execute        # the real soak: a builder session per scenario x model
 *   node eval-suite/run-model-eval.mjs --execute --repeats 2 --models opus,sonnet
 *
 * --execute is a DELIBERATE token spend (multiple real builder sessions), never auto-run.
 */
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

// ---- args ----
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const EXECUTE = has("--execute");
const REPEATS = Math.max(1, parseInt(val("--repeats", "1"), 10) || 1);
const MODELS = val("--models", "opus,sonnet").split(",").map((s) => s.trim()).filter(Boolean);
const WORKTREE_ROOT = val("--worktree-root", "C:\\AI Projects\\factory-worktrees");

// ---- scenarios: the simple DS-conformance class; base = the PRE-conformance commit ----
const SCENARIOS = [
  { id: "titlestatus",        issue: "REA-67", base: "d6177a1~1", test: "src/features/closing/TitleStatus.conformance.test.tsx",            component: "src/features/closing/TitleStatus.tsx" },
  { id: "capitalcalltracker", issue: "REA-62", base: "7378f95~1", test: "src/features/capital-raise/CapitalCallTracker.conformance.test.tsx", component: "src/features/capital-raise/CapitalCallTracker.tsx" },
  { id: "closingchecklist",   issue: "REA-60", base: "6c13549~1", test: "src/features/closing/ClosingChecklist.conformance.test.tsx",        component: "src/features/closing/ClosingChecklist.tsx" },
];

const brief = (s) =>
  `Apply design-system conformance to ${s.component}: replace every hardcoded design literal ` +
  `(hex colors, px sizes, raw spacing) with the design-system tokens/primitives; PRESERVE all ARIA ` +
  `roles across the swap (a DS primitive may render a different element). The acceptance criterion is ` +
  `the committed conformance test ${s.test} -- make it pass. Run typecheck + lint + that test before ` +
  `finishing. Touch only the component; if a token/variant is missing, extend the design-system first.`;

function sh(cmd, opts = {}) {
  try { return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts }); }
  catch (e) { return ((e && e.stdout) || "") + ""; }
}

// ---- cost: aggregate a worktree's transcript usage (the same source Track 2's sensor reads) ----
const slugFor = (p) => p.replace(/[^a-zA-Z0-9]/g, "-");
function readUsage(worktreePath, sinceMs) {
  const base = join(homedir(), ".claude", "projects");
  const slug = slugFor(worktreePath);
  const out = { in: 0, out: 0, cw: 0, cr: 0 };
  if (!existsSync(base)) return out;
  for (const d of readdirSync(base)) {
    if (d !== slug && !d.startsWith(slug + "-")) continue;
    const dir = join(base, d);
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".jsonl")) continue;
      let lines = [];
      try { lines = readFileSync(join(dir, f), "utf8").split("\n"); } catch { continue; }
      for (const ln of lines) {
        if (!ln.includes('"usage"') || !ln.includes('"input_tokens"')) continue;
        let o; try { o = JSON.parse(ln); } catch { continue; }
        const u = o && o.message && o.message.usage;
        if (!u) continue;
        if (sinceMs && o.timestamp && Date.parse(o.timestamp) < sinceMs) continue;
        out.in += u.input_tokens || 0; out.out += u.output_tokens || 0;
        out.cw += u.cache_creation_input_tokens || 0; out.cr += u.cache_read_input_tokens || 0;
      }
    }
  }
  return out;
}
const PRICE = (m) => (/opus/.test(m) ? 15 : /sonnet/.test(m) ? 3 : /haiku/.test(m) ? 1 : 5);
const effUsd = (u, m) => ((u.in + 0.1 * u.cr + 1.25 * u.cw + 5 * u.out) * PRICE(m)) / 1e6;

// ---- one build+score run (the --execute soak) ----
function runOne(model, s, rep) {
  const wt = join(WORKTREE_ROOT, `eval-${s.id}-${model}-${rep}`);
  const since = Date.now();
  sh(`git worktree add -f --detach "${wt}" ${s.base}`);
  sh(`npm install --no-audit --no-fund`, { cwd: wt, timeout: 5 * 60 * 1000 });
  const settings = join(homedir(), ".claude", "settings-automation.json");
  // harness-isolated builder run: ONLY --model varies.
  sh(`claude -p "${brief(s).replace(/"/g, '\\"')}" --model ${model} --settings "${settings}"`, { cwd: wt, timeout: 25 * 60 * 1000 });
  // score: the committed conformance test (deterministic, code-based; exit code = pass/fail).
  let pass = 0;
  try { execSync(`npx vitest run --config vitest.config.ts ${s.test}`, { cwd: join(wt, "prototype"), stdio: "ignore", timeout: 5 * 60 * 1000 }); pass = 1; } catch { pass = 0; }
  const usage = readUsage(wt, since);
  sh(`git worktree remove -f "${wt}"`);
  return { pass, usage, usd: effUsd(usage, model) };
}

// ---- main ----
const matrix = [];
for (const model of MODELS) for (const s of SCENARIOS) for (let r = 1; r <= REPEATS; r++) matrix.push({ model, s, r });

if (!EXECUTE) {
  console.log("DRY-RUN (no tokens spent).\n");
  console.log(`  models   : ${MODELS.join(", ")}`);
  console.log(`  scenarios: ${SCENARIOS.map((s) => `${s.id}(${s.issue})`).join(", ")}`);
  console.log(`  repeats  : ${REPEATS}   =>  ${matrix.length} builder runs`);
  console.log(`\nHarness-isolation: per run, ONLY --model varies (same brief / base commit / scorer).`);
  console.log(`Each run: worktree @ base -> npm install -> claude -p (builder) --model -> conformance test + cost.`);
  console.log(`\nRun the real measurement:  node eval-suite/run-model-eval.mjs --execute --repeats 2`);
  process.exit(0);
}

const rows = [];
for (const { model, s, r } of matrix) {
  process.stderr.write(`run ${model}/${s.id}#${r} ... `);
  const res = runOne(model, s, r);
  process.stderr.write(`${res.pass ? "PASS" : "FAIL"}  $${res.usd.toFixed(2)}\n`);
  rows.push({ model, scenario: s.id, rep: r, ...res });
}

const byModel = {};
for (const m of MODELS) {
  const rs = rows.filter((x) => x.model === m);
  const pass = rs.reduce((a, x) => a + x.pass, 0);
  byModel[m] = { runs: rs.length, pass, rate: rs.length ? pass / rs.length : 0, usd: rs.reduce((a, x) => a + x.usd, 0) };
}
const date = new Date().toISOString().slice(0, 10);
const out = [];
out.push(`# Model A/B scorecard -- ${date}`, "");
out.push(`Simple DS-conformance class. Harness-isolated (only --model varies). ${REPEATS} repeat(s).`, "");
out.push(`| model | pass-rate | runs | effective USD |`, `|---|---|---|---|`);
for (const m of MODELS) { const b = byModel[m]; out.push(`| ${m} | ${(b.rate * 100).toFixed(0)}% (${b.pass}/${b.runs}) | ${b.runs} | $${b.usd.toFixed(2)} |`); }
out.push("", "## Per run", "", `| model | scenario | rep | result | USD |`, `|---|---|---|---|---|`);
for (const x of rows) out.push(`| ${x.model} | ${x.scenario} | ${x.rep} | ${x.pass ? "PASS" : "FAIL"} | $${x.usd.toFixed(2)} |`);
out.push("", "## Decision", "", `Drop the simple DS-conformance class to sonnet ONLY if sonnet's pass-rate matches opus AND the USD saving is material; otherwise keep opus. The eval decides, not a hunch.`);
const dir = join(process.cwd(), "eval-suite", "results");
mkdirSync(dir, { recursive: true });
const file = join(dir, `model-scorecard-${date}.md`);
writeFileSync(file, out.join("\n"));
console.log(`\nscorecard -> ${file}`);
for (const m of MODELS) { const b = byModel[m]; console.log(`  ${m}: ${(b.rate * 100).toFixed(0)}% pass, $${b.usd.toFixed(2)}`); }
process.exit(0);
