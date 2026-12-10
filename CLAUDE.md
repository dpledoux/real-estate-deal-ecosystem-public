# Real Estate Deal Ecosystem

A multi-persona deal hub prototype — investor + broker + lender + attorney + title coordinating on shared deals. Built on React + Vite + TanStack, with a team-OS foundation around the code.

## Three-system architecture (harness / wiki / project) — read first

This repo is **one of three layered systems**; keep changes in the right layer (see [`plans/2026-06-03-three-systems-decoupling.html`](plans/2026-06-03-three-systems-decoupling.html)).

1. **Harness** — *how every agent behaves*. The generic factory agents, orchestrator, `build-with-tests`, hooks, and Z1/Telegram safety live in the shared **[`claude-harness`](C:/AI Projects/claude-harness)** repo, installed into `~/.claude/` (so this project **inherits** them; a harness fix improves every project). **They are no longer copied into this repo.** Override one only by adding a same-named file under this repo's `.claude/`.
2. **Wiki** — *separate knowledge service* at `C:/AI Projects/wiki` (its `compiled/` tier is the vetted source of truth). Reached via the global `wiki-lookup` skill + `wiki-before-web` hook. Its machinery (`compile-wiki`, `poll-notebooklm`, …) lives in the wiki, not here.
3. **Project (this repo)** — *only this product's shape*: the `domain-real-estate` / `mock-data-real-estate` / `prd-writer` / `design-system-html` skills, `agents/_archive/`, the wired `hooks`/`safety`/`scripts`, and the two files the harness reads to make itself concrete:
   - **`.claude/factory.config.json`** — Linear team/state/label IDs, project + worktree roots, telegram bridge.
   - **`.claude/project-profile.yaml`** — personas, buildable packages (uiDirs/dataDirs/backendStyle), `designSystemGate`, domain pointer.

**Routing litmus test — for any change, ask in order:** (1) *"Would I want this verbatim in an unrelated project?"* → **harness** (`claude-harness`). (2) *"Is it a fact I'd consult, not a behavior?"* → **wiki** (`raw/` to feed, `compiled/` once vetted). (3) *"Only makes sense for this product?"* → **project** (config / profile / domain skills). (4) *"Generic behavior, this project needs a twist?"* → harness stays generic; add a **local override** here — never edit the harness for one project.

## Doc index

| Where to look | What's there |
|---|---|
| [llms.txt](llms.txt) · [AGENTS.md](AGENTS.md) | **Agent front door** — start here: one hop to the graph, every folder index, the intent contract, the human guides |
| [product/](product/CLAUDE.md) | PRDs, strategy, customer personas, competitive research |
| [engineering/](engineering/CLAUDE.md) | Implementation plans, RFCs, bug investigations |
| [design/](design/CLAUDE.md) | Living design system (HTML), mockups, component library specs |
| [analytics/](analytics/CLAUDE.md) | Metrics, schemas, queries (for when product ships) |
| [docs/domain/](docs/domain/) | Real estate glossary, deal lifecycle, personas |
| [docs/how-to/](docs/how-to/) · [docs/reference/](docs/reference/) | Human how-to + reference guides (Diátaxis); `llms.txt` is the agent render of the same source |
| [docs/transcripts/](docs/transcripts/) | Source transcripts (team-os, HTML plans) |
| [plans/](plans/CLAUDE.md) | Saved plan artifacts (HTML, dated) |
| [prototype/](prototype/) | The React app — scaffolded in a future phase |
| [prototype/documentation/](prototype/documentation/) | The **intent contract** — as-built persona-visibility (`permissions.md`), flows, tests; the validator checks every issue against it |
| [feature-index.yaml](feature-index.yaml) | Master lookup: feature → PRD, RFC, plan, schemas |

## The Factory (the default way features get built)

This repo runs a **software factory** (see [`plans/2026-05-29-agent-factory.html`](plans/2026-05-29-agent-factory.html)): seven tool-restricted specialist agents chained by an orchestrator through a Linear-tracked pipeline, with one human gate at the plan/epic level. **You steer the plan; the agents execute and self-orchestrate; you validate the result.**

| Factory agent | Model | Role (fixed-order output contract) |
|---|---|---|
| `codebase-researcher` | sonnet | Maps the relevant code before anything is built (Read-only) |
| `story-writer` | opus | Idea → one testable user story + acceptance criteria (Read-only) |
| `spec-writer` | opus | Story → technical brief / blueprint (Read-only) |
| `backend-builder` | opus | Data layer of the issue's **target package** — Zod + MSW + services (prototype) or utils (design-system); backend lane only |
| `frontend-builder` | opus | UI layer of the issue's **target package** — React components + UI tests (prototype or design-system); frontend lane only |
| `test-verifier` | opus | Acceptance tests proving the story (test files only) |
| `implementation-validator` | opus | Compares impl vs story/brief, reports gaps by severity, files new bugs/stories (Read-only) |

**Pipeline:** `Backlog → spec → build(backend→frontend) → verify → validate → PR → CI → auto-merge → Done`. Validator Criticals loop back to the named builder (cap 3 cycles → `Blocked`). **The only human gate is at the plan/epic level** (`/factory plan` story-list approval) — there is **no human PR-merge gate**: once `verify` + `validate` are green and the PR's CI passes, the factory squash-merges it and moves the issue to `Done`, auto-unblocking dependents. Run it with `/factory plan "<goal>"` (creates the Linear epic + stories) then walk away — the background scheduler (`factory-heartbeat.ps1`) launches up to **3 detached per-issue `/goal` sessions**, each running `/factory run <issue-id>` in its own out-of-repo worktree and driving that one issue to merged (`/goal` re-invokes turns until done; `--dangerously-skip-permissions` auto-approves tools). Conventions live in the [`build-with-tests`](.claude/skills/build-with-tests/SKILL.md) skill; deterministic gates in `.claude/hooks/` + `.github/workflows/ci.yml`.

**DoD front-gate (the default for multi-story PRODUCT epics).** Before `/factory plan` on a multi-story **product** epic, run **[`/epic-kickoff`](.claude/skills/epic-kickoff/SKILL.md)** to co-author the per-epic `dod.yaml` (the outcome-altitude target the epic-grain `outcome-evaluator` scores) and gate it on `dod-lint` — this is the **default, not optional**. It exists because the factory + outcome-loop is a *hill-climbing machine*: without an epic-grain target the per-story proxies saturate at 100% (Goodhart) while the real goal drifts (the 2026-06-12 post-mortem root cause). **Exempt classes** — infra, soak, and DS-conformance epics whose acceptance is **already falsifiable in tests** (forward-sensor + computed-style conformance + console-guard) — **skip the kickoff** (a grill-with-docs DoD interview there is pure ceremony); mark the exemption in the epic's Linear project description. A single already-scoped story or a small add (e.g. "add a toggle to X") goes straight to `/factory plan` with no kickoff. *(The generic statement of intent lives in the `epic-kickoff` skill; this is the project-authoritative default. Mechanical enforcement — a `/factory plan` precondition in the harness — is an available follow-up.)*

**Front door — the factory inbox (drop & walk away).** Besides `/factory plan`, you can feed the factory **session-less**: drop one Markdown file into [`.claude/factory-inbox/`](.claude/factory-inbox/README.md) and leave. The heartbeat ingests it on its next wake (~5 min) and materializes Linear work, routed by `type:` — **plan** → express code stories (research already done live; ingestion just transcribes the `## Stories` manifest), **goal** → full pipeline (the factory researches), **research** → a sourced `research/*.md` doc (the [research-lane](.claude/skills/feature-factory/SKILL.md) via `deep-research`). The inbox is a deposit slot, not a parallel queue — Linear stays the source of truth; ingestion is idempotent (`ingesting/`→`processed/`/`failed/`) and runs as a detached **Z1-vetted** `/factory-ingest` session. Every ingested issue is held on a ~10-min **veto window** (`blocked` + auto-release) with a Telegram summary, so you can cancel/edit before anything builds. In-session, `/factory queue` writes the current plan to the inbox to use the same path. Design: [`plans/2026-06-02-factory-inbox-ingestion.html`](plans/2026-06-02-factory-inbox-ingestion.html).

### Effort & model economics policy

Two levers control an agent run, and they have **different reach** (this is wired, not aspirational):

- **Model** (capability — opus/sonnet/haiku) is **per-agent**: set in each agent's frontmatter (`model:`), so specialists already differ (builders / spec-writer / validator = opus, codebase-researcher = sonnet). This is the dial for "right capability per agent." The Task tool also accepts a per-dispatch model override.
- **Effort** (thinking budget — low/medium/high/xhigh/max) is **per-session ONLY**: it is the goal-session's launch `--effort` flag, and every Task subagent inherits it (the Task tool exposes **no** effort param; agent frontmatter has **no** effort field). So effort is set **once, at launch, tree-wide** — it cannot be set per-builder, and the spec-writer cannot change its own session's effort mid-run.

**The Claude Code default effort is `xhigh`** (Anthropic "Opus 4.7 best practices"; wiki `claude-code-fundamentals`). Passing no flag ⇒ every session runs at xhigh ≈ **4× the cost of `high`** for ~2 points on routine work. So the factory sets `--effort` **explicitly** (wired in [`factory-heartbeat.ps1`](.claude/scripts/factory-heartbeat.ps1)), floored at `high` and raised only where it earns the 4×:

| Launch (where effort is actually set) | Effort | Why |
|---|---|---|
| **goal-session (build)** | per-issue **`effort-<level>` label**, default **`high`** | the build floor (wiki: "`high` for concurrent sessions" — we run ≤3); the planner stamps a label, the heartbeat reads it (`Get-IssueEffort`) at launch |
| issue labelled **`effort-xhigh`** (check-it-twice: multi-file / migration / security) | **`xhigh`** | reserve the 4× for work that needs it |
| **inbox ingest**, **per-issue micro-retro** | **`medium`** | extraction / parsing — non-intelligence-bound |
| **weekly retro** | **`xhigh`** | reasons over a week of transcripts; ~weekly so cost is trivial |
| anything | **never `max`** | wiki: prone to overthinking; reserved for cost-no-object hard problems, which the factory never is |

**Adaptive escalation (the loop ladder):** a goal-session starts at its labelled effort; each prior **loop-count** bumps it **one tier**, ceiling **`xhigh`** — `max` is never reached. A persistent failure at the `xhigh` ceiling hits the loop-guard (cap 3 → `blocked`) and escalates to a **human**, not to more compute (a failure that survives xhigh is almost never an effort deficit).

> Because effort is per-session, "match thinking to complexity" is done at the **issue** grain (the `effort-<level>` label, stamped at plan-time), and "match capability to agent" is the **model** dial (frontmatter). Whether a *simple* issue can safely drop its builders to a **cheaper model** is an **evals** question (hold the harness constant; prove it) — not a guess. The orchestration *driver* model + parallelism ceiling remain overhaul candidates — see [`plans/2026-06-01-agentic-excellence-synthesis.html`](plans/2026-06-01-agentic-excellence-synthesis.html) §B/§D/§Z2.

> **Operating invariants (read before any git work in this repo):**
> - **Your local checkout stays on `main`.** The factory runs entirely in **out-of-repo worktrees** (`C:\AI Projects\factory-worktrees\<issue-id>`) and never checks out a `factory/*` branch in this working tree. If you find yourself on a `factory/*` branch here, return to `main` — do not build on it.
> - **The factory executes only in the background heartbeat process, never inline in an interactive chat.** The interactive `/factory run` does not dispatch builders; it reports the board and lets the heartbeat do the work. Small changes you make directly on `main`; larger changes feed the factory via `/factory plan`.
> - **A goal-session NEVER tears down its own worktree or branch.** `git worktree remove`, `rm -rf <worktree>`, and `git push origin --delete factory/*` are the **heartbeat's** job (the Linear-Done-gated `Prune-MergedWorktrees`) — a squash-merge means branch-ancestry ≠ merged, so only the heartbeat (reading Linear state) knows when teardown is safe. A session that tries to tear down its own workspace only burns a Z1 escalation and risks deleting unmerged work. *(Z1 escalations REA-30/35/38/39/40 were all self-teardown attempts.)*
> - **`gh` is pre-authed via `GH_TOKEN` (from `.factory.env.local`) — never re-auth or shim it.** Do not run `gh auth switch/login/logout/token`, blank/override `GH_TOKEN`, or create a `gh` shim (`gh.bat`/`gh.cmd`/`gh.ps1`). If a `gh` call fails on auth, **surface the error** — the workaround is what burns the loop, not the failure. This is deterministically enforced by [`.claude/hooks/vet-tool-call.js`](.claude/hooks/vet-tool-call.js) (`outOfEnvelope` denies the auth verbs; `ghShim` denies a shim write inside or outside the worktree); this bullet is the *why*, not a second copy of the policy. *(Z1 escalations REA-49/56/62 were gh-auth flailing; the root-cause fix is regenerating the PAT with `pull_requests: read`.)*

> The seven prior **persona agents** (`product-manager`, `designer`, `frontend-engineer`, `architect`, `researcher`, `reviewer`, `qa-tester`) are archived under [`.claude/agents/_archive/`](.claude/agents/_archive/). Their conventions were migrated into the factory agents above; reach for them only for ad-hoc, non-pipeline work.

## MCPs installed

- `refero` — design references (Anthropic-style tokens)
- `shadcn` — pull components on demand
- `playwright` — browser automation for verification
- `chrome-devtools` — live browser inspection
- `github` — PR workflow (needs auth setup; see plans/2026-05-23-environment-setup.html §11)

## Skill layering (when skills overlap, this is the tiebreaker)

Four layers stack here, in priority order from most-specific to most-general:

1. **Domain (this repo's skills + agents)** — `prd-writer`, `engineering-plan`, `plan-html`, `bug-investigation`, `design-system-html`, plus the persona agents. These are the canonical entry points for anything real-estate-specific or artifact-producing.
2. **Process (`superpowers` plugin)** — `brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`, `systematic-debugging`, `subagent-driven-development`, `verification-before-completion`, `requesting-code-review`, etc. Use these as *methodology* — how to think about a step — but route the resulting artifacts through the domain layer.
3. **Tactical execution (`cursor-team-kit` plugin)** — `check-compiler-errors`, `deslop`, `fix-ci`, `fix-merge-conflicts`, `loop-on-ci`, `make-pr-easy-to-review`, `new-branch-and-pr`, `run-smoke-tests`, `thermo-nuclear-code-quality-review`, `verify-this`, `weekly-review`, `what-did-i-get-done`, `control-cli`, `control-ui`, `review-and-ship`, `get-pr-comments`. Tactical, self-routing skills that fire when their trigger conditions match (PR has red checks → `fix-ci`; about to claim something works → `verify-this`; reviewing a non-trivial diff → `thermo-nuclear-code-quality-review`). Skill descriptions are condition-shaped so reviewing/implementing agents auto-invoke them.
4. **Discipline (`andrej-karpathy-skills` plugin)** — `karpathy-guidelines`. Always-on guardrails: surface assumptions, no overbuilding, surgical edits, verifiable success criteria. Applies to every layer above.

**Specific overlap rules:**

- **Plans**: use `/plan` → `plan-html` → `save-plan` (this repo's flow), not superpowers' `writing-plans`/`executing-plans`. Plans live as dated HTML in `plans/`, not markdown.
- **Feature kickoff**: for real-estate features, start with `product-manager` agent + `prd-writer` skill. Reserve `brainstorming` for non-domain greenfield exploration.
- **Bug work**: use `systematic-debugging` for the process; save the artifact via `bug-investigation` to `engineering/`.
- **Code review**: `superpowers:requesting-code-review` and `:receiving-code-review` set the discipline; the `reviewer` agent performs the actual critique. Layer in `cursor-team-kit:thermo-nuclear-code-quality-review` for structural/maintainability lens (file-size cap, code-judo, spaghetti detection) — different lens than correctness-focused review.
- **TDD**: once `prototype/` is scaffolded, `test-driven-development` is the default; `engineering-plan` steps should bake tests-first into each numbered step.
- **Verification triangle (when an agent needs to confirm something works):**
  - `superpowers:verification-before-completion` → **process discipline** ("don't claim done without evidence"). Always-on mindset.
  - `verify-ui` → **UI verification** via Playwright + Chrome DevTools MCPs. Use for any persona-facing browser behavior.
  - `cursor-team-kit:verify-this` → **falsifiable claim verification**. Use when an agent is about to assert "X works" / "Y is fixed" / "Z performs at N" — restate as falsifiable, capture baseline vs. treatment, return VERIFIED / NOT VERIFIED / INCONCLUSIVE.

## Conventions

- **Plans live in `plans/`** as dated HTML: `plans/YYYY-MM-DD-{slug}.html`. The ephemeral `~/.claude/plans/` folder expires in 24–72h.
- **HTML > markdown** for non-trivial plans (see [`plan-html` skill](.claude/skills/plan-html/SKILL.md)).
- **One artifact per feature per type.** A feature has one PRD, one RFC, one plan. Cross-link via `feature-index.yaml`.
- **Dated investigations.** Bug/analytics investigations use `YYYY-MM-DD-{slug}.md` to avoid overwrites.
- **The `design-system` package is the single source of visual truth — and a HARD GATE.** Any UI built in a DS-consuming package (e.g. `prototype`) must conform to it: DS tokens/primitives only (no hardcoded design literals), and a **computed-style conformance test** asserting the rendered box-model equals the design system's actual token values (assert the real value — `0` only where the DS says `0` — never a `padding ≠ 0` heuristic). If the work needs a component/variant/pattern the DS doesn't have, **extend `design-system` first** (its own change/story); improvising an off-system component in the app is a Critical. New UI without a design component is a reason to grow the design system, not to bypass it. **Preserve ARIA roles across the swap.** A DS primitive may render a different element than the markup it replaces — e.g. `CardTitle` renders a `<div>`, not an `<h*>` — which silently drops a role that a journey/e2e test asserts via `getByRole`. When conforming a heading (or any role-bearing element), keep the role: use a native `h*` (or `role=` + `aria-level`) for the DS slot, and add a conformance assertion that the role still resolves. *(Learned from REA-50: a DS-conformed `CardTitle` dropped its `heading` role and broke a `getByRole('heading')` critical-journey test, looping the issue at CI.)*

## First-session prompt (when ready to build)

> Use the `product-manager` agent and `prd-writer` skill to plan the deal-hub MVP. Interview me about multi-persona scope before drafting.

For the full environment-setup history, see [`plans/2026-05-23-environment-setup.html`](plans/2026-05-23-environment-setup.html).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
