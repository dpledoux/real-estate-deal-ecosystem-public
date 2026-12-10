# eval-suite — the factory's unit of trust (B1 / R8)

> "In 2026 the eval suite, not the feature, is the unit of trust." Models churn in weeks;
> an eval — your encoded understanding of what *good* looks like — is the durable moat.

This is the keystone the rest of the proof-over-trust backlog is gated on (B2 proof gates,
B3 adversarial evaluator, B8 eval-evidence-earned auto-merge, retro). The `factory-evals`
SKILL described the practice; **this makes it runnable.**

## What an eval is

`data → task → score`. Here:
- **data** = a factory change's git-diff / file-system state (before→after an issue ran),
- **task** = the change itself,
- **score** = a **0–1 normalized** pass-rate over scenarios, so this week's run is comparable
  to next month's.

## Run it

```
node eval-suite/run-evals.mjs                 # default: origin/main...HEAD
node eval-suite/run-evals.mjs factory/REA-42  # a specific merged factory branch
node eval-suite/golden/run-goldens.mjs        # calibration: scorer vs human label set
```

`run-evals.mjs` prints per-scenario `PASS` / `FAIL` / `SKIP` (skipped = not applicable to this
change) and an overall score. It is **measurement, not a gate** (always exits 0) until the judges
are validated — see the flywheel below. The scoring logic is a pure, exported `scoreChange()`.

`golden/run-goldens.mjs` is the **calibration gate**: it feeds the six offline goldens
(`eval-suite/golden/g1–g6.json`, the 2026-06-12 paired-evals findings) through `scoreChange()`
and asserts the scorer reproduces the human label set. It **exits non-zero on any mismatch** — the
prerequisite (validated TPR *and* TNR) before `run-evals.mjs` is ever wired into auto-merge (B8).
The 2026-06-12 calibration fixed two scorer weaknesses: `touchesDS` now matches
`prototype/src/{features,components}` (so `ds-conformance-test` fires on the DS-consumer class it
was built for, not SKIP), and `no-hardcoded-design-literals` exempts HTML char-entities, `tokens.css`
/ `design-system.html` token *definitions* (`--x:`), and test/conformance lines — moving the cohort
score from ~0.66 toward the judged 1.00.

## The 5 starter scenarios (deterministic, code-based)

Drawn from real factory failure modes. Code-based checks are cheap and run every commit;
reserve LLM-judges (B3) for subjective calls and run them weekly on a sample.

| Scenario | Applies when | Asserts |
|---|---|---|
| `acceptance-test-present` | any change | an acceptance/spec/test (or e2e/__tests__) file is in the diff — `verify` actually ran |
| `ds-conformance-test` | DS / `components/ui` touched | a computed-style / conformance assertion of DS-token box-model — closes the **REA-5 "0-padding"** class |
| `persona-visibility-filter` | data layer touched | a persona-visibility filter exists — the most expensive miss class |
| `no-hardcoded-design-literals` | UI touched | no added hex/px design literals (DS tokens only) |
| `backend-zod-schema` | data layer touched | a Zod schema defines/extends the backend contract |

## The cost axis: model A/B (Track 3) — `run-model-eval.mjs`

`run-evals.mjs` above scores **correctness** (did a merge satisfy its criteria). It says nothing
about whether the work ran on the **right-cost model**. Opus is ~95% of effective token spend
(Track 2's `factory-cost-report.ps1`) and every builder is opus by policy — so the standing
question is whether the **simple DS-conformance class** holds its criterion pass-rate on
**sonnet** at materially lower cost. That's an evals question (CLAUDE.md), and
`run-model-eval.mjs` runs it (this is the skill's "interface-cost evals" axis):

```
node eval-suite/run-model-eval.mjs              # dry-run: prints the run matrix, spends NO tokens
node eval-suite/run-model-eval.mjs --execute --repeats 2
```

Per run the **only** variable is the builder `--model` (harness-isolation — the same model varies
~22% by scaffold). Each run rebuilds a real shipped scenario from its **pre-conformance base
commit**, scores via the committed conformance test (deterministic), and reads token cost the
same way Track 2's sensor does. Output: `eval-suite/results/model-scorecard-<date>.md` (pass-rate
+ effective USD per model) and the keep-opus / drop-to-sonnet decision. `--execute` is a
deliberate token spend, **never auto-run**.

## The DoD gate (Move 1) — `dod-lint.mjs`

`run-evals.mjs` scores a *merge*; `run-model-eval.mjs` scores *cost*. Both operate at **single-story**
granularity — and the 2026-06-12 post-mortem found that's exactly the blind spot: the **product** only
exists at the **whole-epic** altitude, where there was no target at all, so the per-component proxy
saturated (Goodhart) while the real goal drifted. The fix (plans/2026-06-12-outcome-loop-build-plan.html,
Move 1) is a per-epic **Definition of Done** — `dod.yaml` (template: `.claude/epic-dod.template.yaml`) —
and a deterministic gate that keeps it falsifiable:

```
node eval-suite/dod-lint.mjs <path/to/dod.yaml>   # exit 0 = pass, 1 = errors, 2 = bad usage
node eval-suite/dod-lint.mjs --json <file>         # machine-readable result on stdout
```

It **fails finalization** unless every `criteria[].check` resolves: `kind: machine` must name a real
test on disk (a Playwright/Vitest path or `journey:<id>`); `kind: evaluator` must name a rubric the
**outcome-evaluator** agent will judge — the escape hatch that keeps taste expressible but never
*unmeasured*. Zero dependencies (ships its own scoped YAML reader). Golden fixtures:
`fixtures/measurable-dod.yaml` (passes) and `fixtures/vague-dod.yaml` (fails, one rule per criterion).
The `/epic-kickoff` skill co-authors the file with the human and runs this gate before an epic builds;
the `feature-factory` epic-completion step runs the outcome-evaluator against it at the end.

## The flywheel (how this grows — do NOT skip the error-analysis ritual)

1. **Error-analysis first (the domain expert owns it):** open ~100 real factory traces, ~30s
   each, free-text note where something's wrong; axial-code into 5–6 buckets; count. Rank
   failure modes by **evidence**, not taste.
2. Promote the top 2–3 modes to scenarios here (code check if deterministic; else an
   LLM-judge with 5–7 explicit pass/fail conditions).
3. **Validate each judge against hand-labels by TPR *and* TNR separately** — agreement is the
   trap (a judge that always says "pass" scores 90% on a 10%-failure mode).
4. **Online→offline:** run the scorer on live merges; when an online example fails, pull it
   into `eval-suite/golden/`. Only once judges are validated do you wire the score into
   auto-merge (B8). Keep evals that FAIL (`expected_failures`) and re-run them first on a new
   model release — a pass without regression is the green light to adopt.

Sources: wiki `evals` / `error-analysis` (Hamel & Shreya, Goyal, Hetzel); `claude-harness`
`skills/factory-evals/SKILL.md`.
