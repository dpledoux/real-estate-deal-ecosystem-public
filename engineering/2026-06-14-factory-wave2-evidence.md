# Factory Wave 2 — evidence report (living doc)

> The single deliverable of [`plans/2026-06-14-factory-wave2-evidence-experiments.html`](../plans/2026-06-14-factory-wave2-evidence-experiments.html).
> This wave ships **no structural change** — it produces the *data* a later Wave 3 acts on. Each phase appends its findings here; P5 synthesizes and composes the Wave-3 plan.
>
> **Routing:** interactive / harness-deploy / measure-only — never the autonomous factory.
> **Started:** 2026-06-14 · **Owner:** Donovan

| Phase | What it answers | Status |
|---|---|---|
| P0 | Are the four repos safe to run? | ✅ done (no REJECT) |
| P1a | Does the outcome loop see the product? | ✅ done — **PARTIAL correlation**: caught the minor defect, MISSED light-mode (loop is theme-blind + clip-limited) |
| P1c | Harden the loop (dual-theme + full-page capture + theming criterion) | 🔜 NEW, earned by P1a; **gates P2** |
| P1b | Make the LOI page right (light mode primary) | ⏸ after P1c |
| P2 | Adopt the re-split topology? | ✅ **YES (n=1, strong + convergent).** Leaner topology-B: 4/4 in one commit / ~5 min, fully verified. 7-agent topology-A: 2/4, shipped the light fix to main then **stalled ~4h** on the dedupe. Both converged on the *same* fix → adopt leaner as the Wave-3 centerpiece. |
| P3 | Drop builders to sonnet? | ⏳ unattended run (live) |
| P1b | Make the LOI page right (light mode primary) | 🏭 handed to factory (inbox drop → epic + 4 stories building) |
| P4 | Adopt/reference/reject each repo? + corrected TDD claim | ✅ gnhf (keep ours) · ProgramBench (conditioned TDD claim) · superpowers-bench (discoverability instrument; value-A/B is separate) |
| P5 | Synthesize + trigger Wave 3 | 🔜 unblocked — all phases have evidence; compose the Wave-3 plan (leaner-topology adoption = centerpiece) |

---

## P0 — Security vet of the four Kun Chen repos

**Method:** shallow-cloned each to `C:\AI Projects\factory-experiments\<repo>` (outside the product repo), read as inert text. Scanned for: install/postinstall hooks (npm supply-chain), network egress / telemetry / exfil, credential access, global `~/.claude` hook installs (the lavish `setup hooks` pattern), and `--dangerously-skip-permissions` usage. Read in full the scripts that would actually *execute* in P2/P4 (`firstmate/bin/fm-spawn.sh`, `firstmate/bin/fm-bootstrap.sh`, `superpowers-bench/scripts/fetch-skills.sh`). Owner profile baseline: `kunchenguid/no-mistakes` was previously vetted SUSPICIOUS-safe-to-pilot (telemetry-free when built from source) — see `engineering/2026-06-13-no-mistakes-security-audit.md`.

**Clean across all four:** no `postinstall`/`preinstall`/`prepare` npm hooks (the main supply-chain vector); no credential exfiltration (only normal `process.env` pass-through to child agents + CI-secret references in GitHub Actions); no network egress beyond benign badges / npm-registry lockfile URLs / documented telemetry. The `--dangerously-skip-permissions` hits are all expected — these are agent-runners (the same posture as our own factory).

| Repo | Verdict | Key findings | Mitigation for our use |
|---|---|---|---|
| **firstmate** | **SUSPICIOUS — safe to pilot (sandboxed)** | `fm-spawn.sh` clean: spawns `claude --dangerously-skip-permissions` crewmates in disposable **treehouse** worktrees; turn-end hooks written only to the **worktree-local** `.claude/settings.local.json` (git-excluded), never global `~/.claude`. **One real concern:** `fm-bootstrap.sh install` runs `eval "$cmd"` over `curl\|sh` installers and, for the axi family, `npm install -g $1 && $1 setup hooks` — the exact global-hook-install pattern our lavish policy bans. It is **opt-in** (only the explicit `install` subcommand with captain-approved tools; bare detect mode just prints suggestions). | **Never run `fm-bootstrap.sh install`** (esp. the axi branch). Install prereqs (tmux, gh, node, treehouse) by hand, reviewing each. Run crewmates only in disposable worktrees. **Platform:** needs tmux + treehouse → on Windows this means **WSL** (where our local-gate already runs). |
| **superpowers-bench** | **SUSPICIOUS — safe to pilot (sandboxed)** | `fetch-skills.sh` = transparent `curl -sL` of 8 named `SKILL.md` files from `obra/superpowers` (the reputable upstream of our own superpowers plugin). `src/runner.ts` spawns agents with skip-perms (it's a skill-selection eval harness — expected). No install hooks. | Sandbox the agent runs. Review the fetched skills (named, from a trusted source). **Platform:** Node + a CLI on PATH (`claude`) — feasible on Windows. |
| **gnhf** | **SAFE for our use (read-only)** | Identical Umami telemetry to no-mistakes: `tsdown.config.ts` bakes `GNHF_UMAMI_*` at **build time** (defaults empty → noop), runtime `GNHF_TELEMETRY` opt-out. A real CLI (pnpm/tsdown). We only do a **read-only reference comparison vs `factory-heartbeat.ps1`** — no build, no run — so telemetry is moot. | None needed (we never execute it). If ever run: build from source without `GNHF_UMAMI_*` env, same as no-mistakes. |
| **ProgramBench** | **SAFE (Dockerized) — practical gate is Docker** | Python/uv. Executes benchmark tasks **inside Docker containers** (`constants.py`: `PROGRAMBENCH_DOCKER_*`, CPU + timeout caps) = built-in execution sandbox. Pulls test data from HuggingFace (`programbench/ProgramBench-Tests`). The per-task `build.sh`/`run.sh` run *inside* the container, not on the host. uv build backend, no npm hooks. | Safest to actually execute (Docker isolation). **Platform:** needs Docker available on the host — a feasibility gate for P4's TDD reproduction, not a security one. |

**P0 verdict: no REJECT.** All four are SAFE→SUSPICIOUS, consistent with the author's no-mistakes/axi/lavish profile. The two execution-bearing repos (firstmate, superpowers-bench) are safe to pilot **sandboxed**, with the single hard rule: **never invoke `firstmate`'s `fm-bootstrap.sh install`** (the `eval` + `setup hooks` line). The two read/measure repos (gnhf read-only, ProgramBench Dockerized) carry no added risk.

**Feasibility flags carried forward (not security — execution planning):**
- **firstmate (P2)** requires tmux + treehouse → must run under **WSL** on this Windows host. This is real setup cost for the topology A/B and should be weighed in P2's go/no-go.
- **ProgramBench (P4)** requires Docker. If Docker is unavailable, fall back to a *manual* reproduction of the TDD-when-requirements-clear finding (smaller, hand-run) rather than the full rig.

---

## P1 — Prove Wave 1 (the evidence gate)

### P1a — Backtest: does the cohesion loop SEE the product? ✅ (premise validated; awaiting Donovan's correlation read)

**Setup.** Authored a purpose-built DoD for the `/loi` page (Letter of Intent stage) *as it exists on `main`* — `eval-suite/dods/2026-06-14-loi-page-backtest.dod.yaml` (passes `dod-lint`: 2 journeys, 4 criteria). c1–c3 are machine proxies expected green by construction (the page was DS-conformed under REA-76/REA-50); c4 is the whole-page cohesion evaluator — the thing per-component conformance cannot see. The contrast *is* the backtest.

**Result (outcome-evaluator, fresh-context, independent):** verdict **`diverged`** — packet at `packet/loi-backtest/index.html`.

| Criterion | Kind | Result | Evidence |
|---|---|---|---|
| c1 route-smoke floor | machine | **MET** (1.0) | `/deal/bridgewater-flats/loi` mounts, console-guard clean; 10/10 smoke routes pass |
| c2 DS conformance | machine | **MET** (1.0) | `LOIStage.conformance.test.tsx` 24 pass + 2 documented forward-sensors; tokens resolve, native `<h4>` heading role preserved (REA-50) |
| c3 role-gating | machine | **MET** (1.0) | rea-76 `lp persona sees EmptyState` green in a real browser (dev server up on pinned :5200 — no harness gap); LP gated to EmptyState |
| **c4 whole-page cohesion** | **evaluator** | **FAILED** (0.82) | **Two stacked summary strips duplicate each other** — `LOIStage`'s bespoke strip echoes `LOITracker`'s metrics row (Purchase Price $10M, EMD Status, contingencies each appear twice within ~150px). Reads bolted-on = the "conformed-but-disconnected" failure the bar targets. Refute pass did not overturn. |

**Divergence:** `fixable` → build-thread. Collapse the duplicate summaries on `/loi` (drop `LOIStage.tsx:186-238` bespoke strip so `LOITracker`'s row is the single summary, or differentiate them). **Standing gap surfaced:** `/loi` has DS-conformance tests but **no behavioral journey** in `critical-journeys.spec.ts` and sits in no cohesion-measured set → proxy-covered, not loop-covered. That is exactly the condition (proxies saturate while the product drifts) the outcome loop exists to close — the backtest demonstrates it *on this page*.

### P1a — Donovan's correlation read (2026-06-15): **PARTIAL — the loop has a theming blind spot**

Donovan reviewed the packet. Result:
- **Duplicate strips (c4): CONFIRMED real** — "duplicating the data like that is not ideal" — but he called it the *smaller* point. ✓ evaluator–human agree on this one.
- **MISSED, and it's the bigger defect: light mode is broken.** Donovan's first-read issue with the page was that **light mode doesn't render properly** — the evaluator never surfaced it.

**Verified + root-caused (full-page capture, both themes → `packet/loi-backtest/compare/loi-{light,dark}.png`):** in **light mode** the DS-wrapped deal shell (header / metrics / stage tabs) re-themes to light, but **the entire LOI stage body (`LOIStage.tsx` + children) stays dark** → a broken half-light/half-dark page. Dark mode is fully coherent.
- **Root cause:** `prototype/src/styles/tokens.css` defines every app-level `--color-*` **only under `:root`, dark-only — no light-mode token set.** Only the `@rede/design-system` package re-themes (via `[data-ds-root][data-theme=…]`, REA-35); the LOI body consumes the app's dark-only tokens + a bespoke (non-DS) summary strip, so it is **pinned dark**.
- **Why every proxy missed it:** c2 (DS-conformance) asserts "uses a token," not "the token has a light value" — and the bespoke strip isn't DS at all; route-smoke (c1) only checks the route mounts; LP-gating (c3) is theme-agnostic. The whole proxy set is structurally theme-blind. **This is the postmortem's thesis at a new angle: app-level theming + bespoke surfaces live in the gap between per-component conformance and any whole-product check.**

**Why the EVALUATOR missed it (the loop's own blind spots — the real P1a finding):**
1. **The packet only ever captured DARK mode** (default theme; the journeys never toggle `data-theme`). The evaluator judged dark-mode pixels and *could not* see light mode.
2. **The stills were viewport-clipped, not full-page** (Donovan: "the screenshot was cut off… the part I needed wasn't in it") — the evaluator (and the human) saw a partial page.
3. **The cohesion bar / DoD never named theming** — so even a thorough judge had no criterion pointing at it.

**Backtest conclusion (corrected): PARTIAL correlation.** The evaluator caught a real *minor* defect and did not manufacture false ones, but **missed the major defect a human sees first** — because the loop, as built, renders one theme at one clip. The backtest succeeded at its actual job: **it located where the outcome loop cannot see.** That is "the loop working" (the plan's amber-callout case) — and it produces concrete Wave-1 hardening, below, which **must land before P2** (a theme-blind, clip-limited evaluator would score the topology A/B partially blind too — exactly the "unreliable scorer makes the A/B meaningless" gate).

### P1c — Harden the loop (NEW, earned by P1a; **gates P2**) — ✅ project layer DONE (branch `wave2-p1c-loop-hardening`)
Three fixes so the evaluator sees what the human sees:
1. ✅ **Dual-theme capture** — `prototype/playwright.packet.config.ts` reads `PACKET_COLOR_SCHEME` → `use.colorScheme` (the app's default `system` preference follows `prefers-color-scheme`); `eval-suite/epic-packet.mjs` runs the journeys once per theme and labels every artifact `<journeyId>__<theme>`. **Verified:** capture now emits 4 stills + 4 videos (J-LOI/J-LOI-GATE × dark/light); the `J-LOI__light.png` still shows the broken half-light/half-dark page — *the exact defect the dark-only loop missed is now in the packet.*
2. ✅ **Full-page stills** — tall viewport (`1320×2400`) in the packet config; the stage layouts are `height:100%` + internal scroll, so a tall viewport renders the whole page into the end-of-test screenshot (fixes the "cut off" complaint).
3. ✅ **Theming is now a DoD criterion** — `.claude/epic-dod.template.yaml`: cohesion_bar prose now requires light+dark coherence, and a new `c4` evaluator criterion ("no half-light/half-dark page") ships in the template.
   - ⏳ **Harness follow-up (not yet):** the `outcome-evaluator` agent's `cohesion-bar` rubric (in `claude-harness` → `~/.claude/agents/outcome-evaluator.md`) should explicitly say "judge the packet's light AND dark stills." Must be done in the harness repo + `install-harness.ps1` to deploy (commit ≠ deploy). Tracked for the harness PR.

**Proof P1c closes the blind spot:** re-running the packet capture on the *same* `/loi` page now produces a light-mode still that visibly shows the broken theme — so the evaluator, re-run against the hardened packet, would surface the theming divergence it previously missed. P2's scorer is now theme-aware.

### P1b — Forward run ("make the LOI page right") — scope now set by P1a; ⏸ pending go
The forward run proves the *automation* (epic-kickoff → factory build → heartbeat `Invoke-EpicEvalScan` → packet, zero new standing touches). Scope, in priority order:
1. **Fix light mode (primary)** — add a light-mode token set to `tokens.css` (mirror from `design/design-system.html`) and make the LOI body (incl. the bespoke strip) consume re-theming tokens / DS primitives so it flips with the shell. *This likely belongs to the `design-system` layer first* (the DS is the source of visual truth) — route accordingly.
2. **Collapse the duplicate summary strips (secondary)** — per the c4 divergence.
3. **Add a `/loi` behavioral journey + dual-theme capture** so the surface becomes loop-covered, not proxy-covered.

Not kicked yet — P1b builds *on* the P1c-hardened loop (so the rebuilt page is judged in both themes). Sequence: **P1c → P1b**.

## P3 — opus-vs-sonnet model A/B ✅ (sonnet non-inferior at ~9× lower cost — on the SIMPLE class only)

`node eval-suite/run-model-eval.mjs --execute --repeats 2 --models opus,sonnet` — 12 harness-isolated builder runs (only `--model` varies; same brief / base commit / deterministic committed conformance scorer). Scorecard: `eval-suite/results/model-scorecard-2026-06-15.md`.

| model | pass-rate | effective USD | per-run range |
|---|---|---|---|
| opus | 100% (6/6) | $176.49 | $15–49 |
| sonnet | 100% (6/6) | $19.42 | $2.72–3.85 |

**Decision (pre-registered rule applied):** sonnet is **non-inferior on DoD-pass (100% = 100%, zero regressions) at ~9× lower effective cost** → **route the simple / mechanical DS-conformance issue class to sonnet builders** (Wave-3 Move 6, behind a model/effort policy; measured, not a hunch).

**Scope + caveats — do NOT over-read:**
- Covers the **simple DS-conformance class only** (3 scenarios: titlestatus, capitalcalltracker, closingchecklist). The decision rule's "hard subset" (coupled/complex work) is **not in this eval** → this licenses sonnet for the *simple* class, **not** for coupled work. No parity data on hard tasks yet (P2's discriminating set + a future hard-class eval would test that).
- The pass-rate is **saturated** (100/100 on a deterministic test for an easy mechanical task) — it measures "can sonnet clear the floor" (yes), not quality headroom on hard tasks. A saturated proxy is exactly the Goodhart trap the postmortem warns about; read this as "sonnet clears the simple-class floor," not "sonnet ≡ opus."
- Measure-only; the model dial stays the human's call.

## P4 — Repo evals

### P4 · gnhf vs `factory-heartbeat.ps1` — reference memo ✅ (verdict: **KEEP ours; mine gnhf to harden the inner loop**)

**What gnhf is.** A [ralph](https://ghuntley.com/ralph/)-style **single-objective** overnight orchestrator: one prompt → loop { build iteration prompt (inject `notes.md`) → invoke agent non-interactive → success? commit + append notes : `git reset --hard` / repair → 3 consecutive failures? abort } until a cap/stop-condition. Agent-agnostic (claude/codex/copilot/pi/rovodev/opencode + ACP), cross-platform (incl. Windows), polished: `--max-iterations`/`--max-tokens`/`--stop-when`, `--worktree` for parallel runs, `notes.md` cross-iteration memory, resume, `--prevent-sleep` (Windows `SetThreadExecutionState`), JSONL debug log, permanent exit summary.

**The "thin version" test — does it apply here? NO.** gnhf and our heartbeat operate at **different altitudes**:
- **gnhf = the inner loop** (iterate one objective to done) — essentially what a single `/goal` session does, generalized + hardened + agent-agnostic. It has **no** notion of a work *queue*, specialist agents, a structured spec→build→verify→validate pipeline, a DoD, or independent evaluation.
- **our `factory-heartbeat.ps1` = the outer orchestration** — a **Linear-queue-driven** scheduler launching ≤3 detached per-issue pipelines, each a 7-agent chain → PR → CI auto-merge → Done → auto-unblock dependents, plus inbox ingestion, effort-by-label, worktree pruning, and `/epic-eval` auto-launch.

So unlike treehouse (where we'd hand-built a thin warm-worktree and the verdict was "cold install is fine") — see [[project-treehouse-warm-worktree]] — gnhf is **not** a fatter copy of something we reimplemented. It's a genuinely more general/hardened primitive *one layer below* our orchestration. The "adopt the form, skip the discipline" pattern does not fire here.

**What our inner `/goal` loop could borrow from gnhf (Wave-3 candidates, all measure/harden, none replace):**
1. **`notes.md`-style per-run scratch memory** — explicit cross-iteration handoff (distinct from our retro-fed `factory-memory/<pkg>.json`, which is post-hoc).
2. **`--stop-when` (natural-language done) + `--max-tokens` mid-run abort** — a per-run *budget* guardrail; complements our cap-3 loop-guard and the account-wide rolling limit with a per-objective ceiling (relevant to the no-CI-overage budget doctrine, see [[feedback-no-ci-overages]]).
3. **`--prevent-sleep`** — directly useful for our unattended Windows heartbeat/eval runs.
4. **Permanent exit summary** (elapsed / iterations / tokens / diff stats / review commands) — a grokable per-run artifact, kin to the epic packet.
5. **Commit-per-iteration + rollback-on-failure** (reset-hard on fail, preserve commit-failures for repair) — a clean inner-loop failure model.
6. **Agent-agnostic ACP layer** — strategic optionality (run codex/gemini as a builder) — feeds the Move-3 topology + model questions.

**Verdict: KEEP `factory-heartbeat.ps1`** (it owns an altitude gnhf doesn't), **reference gnhf** as the design source for hardening the inner `/goal` loop in Wave 3. **No build this wave** (memo only, per the plan).

### P4 · ProgramBench — the conditioned TDD claim (Move-7 wiki fix) ✅ (characterized; full re-run blocked on Docker)

**Docker is unavailable on this host**, so the full Dockerized re-run on our setup is deferred (feasibility gate, not security). The deliverable Move-7 actually needs — *the corrected, conditioned claim* — is recoverable from primary sources without the rig:

- **What ProgramBench is:** "Can Language Models Rebuild Programs From Scratch?" (Yang et al., 2026, arXiv 2605.03546; the clone is a fork of `facebookresearch/programbench`). Task: given **only a compiled binary + its docs**, the agent must architect + implement a codebase reproducing its behavior — i.e. **requirements must be reverse-engineered** (maximally ambiguous). This is the keystone fact: the rig's whole premise is *unclear requirements*.
- **Kun Chen's TDD finding (primary source: his X post, archived `wiki/raw/articles/Post by @kunchenguid on X.md`):** the only delta vs baseline was adding the `obra/superpowers` `test-driven-development` skill; **TDD consistently hurt pass-rate across all 3 difficulty levels** (and raised cost). His stated **failure mode**: *"agents write tests that don't accurately reflect the true requirements, and with TDD are biased into thinking test-passing = done, resulting in incomplete solutions."* Replies pushed back ("bad TDD prompt"; "real agent-TDD is human-supplied tests + implement-until-green"); his rebuttal: that's not how the popular skills work, and "widely shared skills may not be as helpful as perceived."

**The conditioned claim (replaces the wiki's flat "DON'T DO TDD"):**
> Agent-authored TDD is harmful **when the agent must infer the requirements** — it bakes a wrong requirement-guess into the tests, then treats green = done, locking in an incomplete solution. What matters is the **test's fidelity to the true requirement**, not the red-green ritual. TDD helps **only when the requirement is clear** — human-supplied tests/cases, or unambiguous specs — so the test actually encodes the goal. Kun Chen's evidence is the *unclear-requirements extreme* (rebuild-from-binary): there, the agent-written TDD skill hurt across all difficulties. It is **not** evidence against TDD where requirements are crisp.

**Why this matters for us (the epistemics leak):** the wiki raw carries the unconditional punchline ("DO NOT ASK YOUR AGENTS TO DO TDD"); `[[test-driven-development]]` is a **ghost link** (referenced by ~4 compiled articles, no article exists) while other compiled pages still speak of TDD positively — so the corpus holds an unconditioned claim with no compiled home. **Move-7 action:** compile a `test-driven-development` article carrying the conditioned claim above + its condition/confidence (the postmortem's "prescriptive claims must carry their conditions"). **Our own relevance:** the factory's builders write their own tests against an inferred story — the same failure mode — which is precisely why the outcome loop moved the gate to a human-anchored DoD + independent evaluation (the test's fidelity to intent is checked at the epic altitude, not assumed from green).

**If/when Docker lands:** the falsifiable re-run = ProgramBench baseline vs baseline+TDD-skill on ≥2 difficulty tiers, ours setup; predict TDD hurts on the (ambiguous) rebuild tasks AND add a *clear-requirements* control (human-supplied tests) where TDD should NOT hurt — that control is what isolates the *condition* rather than just reproducing his number.

### P4 · superpowers-bench — viable Move-6 instrument, but only HALF of it ✅ (characterized + scoped; full run deferred = the deflation work)

**What it measures:** skill **discovery/selection** — given a task prompt + a skill set, does the agent *find and invoke the right skill from context alone*? 20 tasks (`config/tasks.yaml`), each labelled `expected_skills` + a `trigger_hint`; two conditions (**no-hint** vs **hint**); it runs the agent, detects which skills fired, and grades **precision / recall / F1** vs expected (pass = no missing, no extra). Run: `npm run fetch-skills` → `npm run bench -- matrix --parallel 4` → `report`.

**The sharp finding (it's not the whole Move-6 instrument):** Move 6 has **two** questions, and superpowers-bench only answers one:
1. **Discoverability** — "does the agent *select* the right skill from context?" → **superpowers-bench answers this directly.** It's the perfect instrument for our [[feedback-zero-command-skills]] doctrine (skills must auto-activate from trigger-rich descriptions, not memorized slash-commands). Adapting it to our skills = rewrite `config/tasks.yaml` (≈20 tasks + `expected_skills` for our ~14 harness skills) + point the skill source at our set.
2. **Value (help vs hurt)** — "does *having* a skill improve the outcome, or does it hurt (like the TDD skill did)?" → **superpowers-bench does NOT answer this.** Selection-F1 ≠ outcome quality. The help/hurt question is a **skill-present-vs-absent A/B on task success** — structurally the same as our `run-model-eval.mjs` (P3), but toggling **skill-in-context** instead of **--model**, scored by DoD-pass. The TDD finding (P4·ProgramBench) is exactly this shape.

**Recommendation (Wave-3 Move 6):** adopt **both** instruments — (a) superpowers-bench's pattern for skill *discoverability* over our skills, and (b) a *skill-value A/B* by extending our own eval harness (the P3 pattern, var = skill on/off). The CLAUDE.md already frames deflation as "an evals question" — this says it's **two** evals. **Not run now:** the full adaptation (20-task authoring + a ≥40-session paid matrix) **is** the Move-6 deflation work, explicitly deferred to Wave 3; producing it now would be doing the deferred move. Cheap Wave-3 first step: a 1-task smoke (`npm run bench -- run --condition claude --task explain_code`) to confirm the harness runs in our env before authoring our task set.

**Security note:** runs sandboxed agents with `--dangerously-skip-permissions` (it's an eval harness — expected); `fetch-skills.sh` pulls named SKILL.md files from the reputable `obra/superpowers`. SUSPICIOUS-safe-to-pilot (P0).

## P2 — Topology A/B (the Move-3 gate) ✅ adopt the leaner topology (n=1, strong + convergent)

**The task (one coupled real-backlog item, not a toy):** the LOI page's coupled defect — light mode broke the `/loi` body (half-light/half-dark) **and** the page showed a duplicate summary strip. Decomposed into four parts: S1 app-level light tokens · S2 re-theme `/loi` with the shell · S3 dedupe the summary · S4 a both-themes behavioral journey. Authored once (the P1b inbox drop → Linear epic REA-88…91); both arms attacked the same spec.

**The two arms (concurrent):**
- **topology-A = the incumbent 7-agent chain** (the production factory; REA-88…91 via Linear → heartbeat → detached `/goal` sessions in Windows worktrees).
- **topology-B = the leaner topology** (firstmate-style: one `claude --dangerously-skip-permissions` thread in a WSL treehouse worktree, fed the same spec as a single brief).

**Scorer (pre-registered):** the P1c-hardened outcome instruments — DoD-pass via the journeys, dual-theme visual coherence, + time/commits as the cost proxy. Pre-registered rule: *adopt the leaner topology iff it is non-inferior on DoD-pass with zero hard-case regressions AND cheaper; else keep incumbent. Error-analyze every divergence; n=1 first, expand only if close.*

| | topology-A (7-agent) | topology-B (leaner) |
|---|---|---|
| **Result** | **2 of 4.** S1 (REA-88, #153) + S2 (REA-89, #155) shipped to `main`; **stalled ~4h on S3** (dedupe), S4 never started. | **4 of 4 in one commit** (`7c76c57`). |
| **Wall-clock** | ~45 min/story through the pipeline, then an open-ended stall | **~5 min, one session** |
| **Verification** | S1/S2 merged through the real local-gate | typecheck + lint + **898 unit/conformance** pass; **light & dark render coherent** (full-page capture, verified on Windows Playwright after the WSL `libnspr4` gap); **6/6 e2e journeys** incl the `J-LOI-LIGHT` #151 regression guard topology-B *itself authored* |
| **Approach quality** | correct, but the dedupe (S3) is where it hung | a clean root-cause fix; the light-token bridge is identical in spirit to A's |

**Convergent validity (the strongest single signal):** *both* topologies independently arrived at the **same** core fix — a `[data-ds-root][data-theme='light']` block in `tokens.css` that remaps the app `--color-*` family onto the DS light tokens. Two independent agent lineups landing the same mechanism is strong evidence the fix is correct *and* that neither topology is hallucinating the solution — the leaner one just got the whole job done ~10× faster and **complete**, where the 7-agent chain shipped the core then choked on the polish.

**Decision-rule application:** non-inferior on DoD-pass? **Exceeded** (4/4 vs 2/4). Zero hard-case regressions? **Yes** — it passes the coupled hard case (light-mode body re-theme) that A's pipeline never reached, and dark is unchanged. Cheaper? **Decisively** (~5 min/one session vs ~4h-and-stalled). → **Rule fires: adopt the leaner topology.**

**Caveats (this is evidence, not faith):**
1. **n=1.** One coupled task, one run per arm. Strong + convergent, but not replicated — Wave-3 should re-run on 1–2 more tasks (incl one *simple* task) before ripping out the incumbent.
2. **topology-A's stall is now better understood, not fully root-caused.** It is *not* "couldn't do the task" — it shipped S1+S2 correctly. It hung on S3 (dedupe), an in-place edit/coordination step. Whether that's the 7-agent topology's coordination overhead or an incidental factory bug is unconfirmed; either way "more prone to getting stuck on a mid-chain step" is itself a finding.
3. **Environment confound.** topology-A ran on the Windows factory; topology-B in WSL. The wall-clock gap is partly topology, partly environment.
4. **topology-B's fix is verified-but-unmerged.** It lives on an experimental branch. The light fix is *already on main* via topology-A (#153/#155); the residual value is the **dedupe (S3) + journey (S4)**, which topology-B has verified and which will land rebased onto current `main` (dropping the now-redundant light block).

**Verdict → Wave-3 centerpiece.** Adopt the leaner topology as Move-3's go-forward lineup; topology-A's remaining stories (REA-90/91) are **cancelled** (the 7-agent spend the owner wanted to stop), with their residual value carried by topology-B's output. Wave-3 opens by firming up caveat #1 (replicate on 1 simple + 1 coupled task) and #2 (root-cause the stall) *as the first validation steps*, not as a reason to delay the migration.



