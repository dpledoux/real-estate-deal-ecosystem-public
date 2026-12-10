# Factory Billing Measurement (Phase 3)

**Status:** scaffold — awaiting one real feature run.
**Gates:** Wave 3 of [`plans/2026-06-01-agentic-excellence-synthesis.html`](../plans/2026-06-01-agentic-excellence-synthesis.html) (§D/§Z2 — driver model + parallelism). Boris's "don't optimize ahead of a use case that scales" + our own Phase-3 gate: measure real cost before raising the driver model or `MaxConcurrent`.

## The question

**How many tokens / how much does ONE feature cost to ship through the factory on the Pro subscription?** Until we know, raising the goal-session driver from `sonnet` to `opus-high` or lifting `MaxConcurrent` past 3 is guessing.

## Method (run once a real feature is queued)

1. Pick (or `/factory plan`) one representative, independently-shippable feature.
2. Let the now-**vetted** factory run it end-to-end (research → spec → build → verify → validate → PR → auto-merge). **Watch this first run** — it doubles as the live end-to-end validation of the §Z1 cutover and reveals any allow-list gaps (a miss → a Telegram pause, never a failure).
3. Record per the table below. Sources: the per-issue session logs in `.claude/logs/factory-inflight/<id>.out.log`, `claude` usage / `/cost` if surfaced, wall-clock from the heartbeat `LAUNCH`→`merged` log lines, and the subscription usage view.

## Record

| Metric | Value (first run — REA-25, 2026-06-02) |
|---|---|
| Feature / issue id | REA-25 — port DealSummaryCard → prototype (express-lane, check-it-twice) |
| Ledger steps run (spec→merged) | spec → backend (SKIPPED, UI-only ✓ §Z5) → frontend → verify → validate → pr → merged |
| Validator loop-backs (cycles) | 0 — but it shipped a RED gate (typecheck+lint) the validator/verify did not catch → see findings |
| Telegram approval pauses (count + what) | ~6+, almost all spurious: benign chained reads (`git status`, `npm run typecheck`, `ls\|\|echo`) + Linear-via-curl. Over-escalation, now tuned. |
| Wall-clock launch → merged | confounded (~20 min nominal, but the quoting-bug failure + stale-reclaim re-run + manual intervention muddied it) — re-measure on a clean run |
| Tokens (if surfaced) / subscription % consumed | not surfaced (detached `claude -p` doesn't expose per-session usage) |
| Driver model used | sonnet — drove the pipeline fine (good spec, correct §Z5 backend-skip); no evidence it needs opus |
| Notable allow-list gaps found | benign shell-chaining (`&&`/`\|\|`/`2>&1`); Linear via curl (MCP not loaded in detached session). Both tuned (`49ea0c1`). |

## First-run findings (the real value — feed to factory-retro)

The run was atypical (it surfaced bugs as it went), so the cost numbers are noisy; the **defects found** are the payload:

1. **PS 5.1 `Start-Process -ArgumentList @(...)` doesn't quote spaced paths** → `--settings C:\AI` → every detached launch (goal/ingest/retro) silently broken since the §Z1 cutover. **Fixed `018478d`** (explicit quoted command string).
2. **Z1 over-escalation:** chaining guard escalated every `&&`/`\|\|` wholesale → tap-flood on benign reads. **Fixed `49ea0c1`** (segment-aware + Linear network allow).
3. **Merge gate not enforced:** GitHub branch protection required only `design-system`, not `prototype` → PR #23 merged with `prototype` CI FAILED. **Fixed** (user added `prototype` to required checks; recommend also "require up to date").
4. **Builder shipped a red gate** (typecheck `exactOptionalPropertyTypes` + lint `react-refresh`) and the pipeline marched to PR without catching it. **Fixed** by hardening feature-factory's `pr` step to run the full gate before opening a PR + `merged` to loop-on-CI (`c34f9c5`).
5. **Orphan process pile-up:** 81 `node`/`claude` processes accumulated over ~2 days (wedged/paused sessions never reaped). **Fixed** (heartbeat reaper kills sessions past 60-min wall-time, `c34f9c5`); the existing 81 clear on reboot. Windowless launches (suppress the transient console window) deferred — cosmetic.

**Net:** the factory *can* build a correct, on-spec feature (§Z5 generalization + express-lane both work), but it took five gate-fixes to make the autonomous path trustworthy. Re-run a clean feature to capture real cost numbers now that the gates hold.

## Decision it feeds (§D / §Z2)

- If a feature is **cheap** (small subscription %): safe to raise `MaxConcurrent` and/or move the driver to `opus-high` for sharper orchestration.
- If a feature is **expensive**: keep `sonnet` + 3, or move to API billing for headroom (the heartbeat already self-pauses on subscription limits).
- Either way, fold the finding into the next `factory-retro` (it now reviews this deferred item against its trigger).

## Note

Per-session token capture isn't automatic in the detached `claude -p` model, so this is a deliberate, observed measurement on the first real run — not standing instrumentation. If we later want continuous cost tracking, add a post-session usage parse to the heartbeat once `claude -p` exposes per-session usage in its output.
