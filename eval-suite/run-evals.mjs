#!/usr/bin/env node
/**
 * run-evals.mjs -- the factory-evals keystone (B1 / R8 of the 2026-06-05 audit), made
 * RUNNABLE instead of a dormant SKILL.md.
 *
 * "In 2026 the eval suite, not the feature, is the unit of trust." An eval is
 * data -> task -> score. Here the *data* is a factory change's git-diff / file-system
 * state, the *task* is the change itself, and the *score* is a 0-1 normalized pass-rate
 * over deterministic, code-based scenarios (cheap; reserve LLM-judges for subjective
 * calls -- see eval-suite/README.md). Five starter scenarios drawn from REAL factory
 * failure modes (REA-5 DS-conformance, the persona-visibility security class, etc.).
 *
 * Usage:  node eval-suite/run-evals.mjs [<git-range>]      (default: origin/main...HEAD)
 *         node eval-suite/run-evals.mjs factory/REA-42      (a merged factory branch)
 *
 * Measurement, not a gate (yet): always exits 0. Wire it into auto-merge (B8) only
 * once the judges are validated against hand-labels (TPR/TNR) on a real trace corpus.
 *
 * P5 calibration (2026-06-12 retro / paired factory-evals doc): the scorer scored
 * ~0.66 vs the judged 1.00 on the DS-consumer cohort because (1) `touchesDS` did not
 * match `prototype/src/{features,components}` so `ds-conformance-test` SKIPped 21/23,
 * and (2) `no-hardcoded-design-literals` false-positived on HTML char-entities, on
 * `tokens.css`/`design-system.html` token DEFINITIONS, and on px/hex inside
 * test/conformance lines. The scoring logic is now a PURE, EXPORTED `scoreChange()`
 * so the offline calibration set (`eval-suite/golden/`) can assert the scorer
 * reproduces the human label set before this is ever wired into auto-merge (B8).
 */
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// A test/spec/acceptance/e2e file. Used both to credit `acceptance-test-present`
// and to EXEMPT a line from the design-literal check (an assertion is not a violation).
const TEST = /(^|[./])(acceptance|spec|test)\.[cm]?[jt]sx?$|(^|\/)(e2e|__tests__|tests)\//i;

// Which layers a change touches. Exported for the golden calibration suite.
export function classify(files) {
  const touchesUI = files.some(
    (f) => /(components|features|pages|\/ui\/|design-system\/src)/i.test(f) && /\.[cm]?[jt]sx?$/.test(f)
  );
  const touchesData = files.some((f) => /(\/lib\/|\/mocks\/|services|schema)/i.test(f) && /\.[cm]?ts$/.test(f));
  // P5 fix #1: DS-*consumer* stories live in prototype/src/{features,components}. The
  // ds-conformance scenario was built for exactly this REA-5 "0-padding" class but
  // SKIPped on it because touchesDS only matched `design-system/src | components/ui/`.
  const touchesDS = files.some(
    (f) => /design-system\/src|components\/ui\/|prototype\/src\/(features|components)\//i.test(f)
  );
  return { touchesUI, touchesData, touchesDS };
}

// P5 fix #2: a "design literal" is a hex color / px geometry that is an actual DESIGN
// VALUE living in a shipped component. The DS-gate exempts, by its own definition:
//   - HTML numeric char-entities (`&#10003;`) -- decorative glyphs, not colors
//   - CSS custom-property DEFINITIONS (`--x: ...`) -- the "extend the DS first" source
//     of truth (in tokens.css / design-system.html), not a violation
//   - lines inside test / spec / conformance / e2e files -- assertions + comments
// Every flagged line on the 2026-06-12 cohort fell into one of these (zero genuine
// smuggled literals). The match is file-AWARE, so the exclusions can be applied.
const isExemptFile = (f) =>
  !f || TEST.test(f) || /conformance/i.test(f) || /(^|[\\/])tokens\.css$/i.test(f) || /design-system\.html$/i.test(f);
const isTokenDef = (line) => /^\+?\s*--[\w-]+\s*:/.test(line); // a CSS custom-property DEFINITION
const HEX = /(?<!&)#[0-9a-fA-F]{3,8}\b/; // (?<!&) excludes HTML char-entities like &#10003;
const PX = /:\s*\d+px\b/;
function designLiteralOffenders(addedByFile) {
  return addedByFile.filter(
    ({ file, line }) => !isExemptFile(file) && !isTokenDef(line) && (HEX.test(line) || PX.test(line))
  );
}

// The PURE scorer: data -> per-scenario { applies, pass, why } + a 0-1 score.
// `addedByFile` is [{file, line}]; `added` (raw "+..." lines) is accepted for
// back-compat and synthesized into addedByFile (no file => no exclusion possible).
export function scoreChange({ files = [], added = [], addedByFile = null } = {}) {
  const abf = addedByFile || added.map((line) => ({ file: null, line }));
  const lines = abf.map((a) => a.line);
  const { touchesUI, touchesData, touchesDS } = classify(files);

  const scenarios = [
    {
      name: "acceptance-test-present",
      applies: () => files.length > 0,
      check: () => ({
        pass: files.some((f) => TEST.test(f)),
        why: "an acceptance/spec/test (or e2e/__tests__) file is in the diff -- verify actually ran",
      }),
    },
    {
      name: "ds-conformance-test",
      applies: () => touchesDS,
      check: () => ({
        pass:
          files.some((f) => /conformance|computed|box-?model/i.test(f)) ||
          lines.some((l) => /getComputedStyle|toHaveComputedStyle|conformance/i.test(l)),
        why: "a computed-style / conformance assertion of DS-token box-model (closes the REA-5 '0-padding' class)",
      }),
    },
    {
      name: "persona-visibility-filter",
      applies: () => touchesData,
      check: () => ({
        pass: lines.some((l) => /persona|visib|canView|canSee|allowedPersonas|filterBy.*persona/i.test(l)),
        why: "a persona-visibility filter on the changed data layer (the most expensive miss class)",
      }),
    },
    {
      name: "no-hardcoded-design-literals",
      applies: () => touchesUI,
      check: () => {
        const offenders = designLiteralOffenders(abf);
        return {
          pass: offenders.length === 0,
          why: `no added hex/px DESIGN literals (char-entities, token defs, and test/conformance lines exempt); offenders=${offenders.length}`,
        };
      },
    },
    {
      name: "backend-zod-schema",
      applies: () => touchesData,
      check: () => ({
        pass:
          lines.some((l) => /z\.(object|string|number|enum|array|union|boolean)\(/.test(l)) ||
          files.some((f) => /schema/i.test(f)),
        why: "a Zod schema defines/extends the backend contract (typed data layer)",
      }),
    },
  ];

  const results = {};
  for (const s of scenarios) {
    if (!s.applies()) {
      results[s.name] = { applies: false, pass: null, why: "not applicable" };
      continue;
    }
    const r = s.check();
    results[s.name] = { applies: true, pass: r.pass, why: r.why };
  }
  const applicable = Object.values(results).filter((r) => r.applies).length;
  const passed = Object.values(results).filter((r) => r.applies && r.pass).length;
  return { results, applicable, passed, score: applicable ? passed / applicable : 1 };
}

// ---- CLI: build the change from a git range, score it, print. (exit 0 = measurement) ----
function sh(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8" });
  } catch (e) {
    return ((e && e.stdout) || "") + "";
  }
}

// Parse `git diff --unified=0` into added lines WITH their file, so the literals
// scenario can exempt token defs / test lines (which need file context).
export function changeFromGit(range, shImpl = sh) {
  const files = shImpl(`git diff --name-only ${range}`)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const addedByFile = [];
  let cur = null;
  for (const l of shImpl(`git diff --unified=0 ${range}`).split("\n")) {
    const m = /^\+\+\+ b\/(.+)$/.exec(l);
    if (m) {
      cur = m[1];
      continue;
    }
    if (l.startsWith("+") && !l.startsWith("+++")) addedByFile.push({ file: cur, line: l });
  }
  return { files, addedByFile, added: addedByFile.map((a) => a.line) };
}

// Run as a CLI only (NOT when imported by the golden calibration suite).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = process.argv[2] || "origin/main...HEAD";
  const range = /\.\.\./.test(arg) ? arg : `origin/main...${arg}`;
  const data = changeFromGit(range);
  const { results, applicable, passed, score } = scoreChange(data);
  console.log(`factory-evals over ${range} -- ${data.files.length} files changed\n`);
  for (const [name, r] of Object.entries(results)) {
    if (!r.applies) {
      console.log(`  SKIP  ${name}`);
      continue;
    }
    console.log(`  ${r.pass ? "PASS" : "FAIL"}  ${name} -- ${r.why}`);
  }
  console.log(`\nscore: ${passed}/${applicable} applicable = ${score.toFixed(2)}`);
  process.exit(0);
}
