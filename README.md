# Real Estate Deal Ecosystem

A multi-persona deal hub for commercial real estate syndication, and the **AI software factory** that builds it.

Investors, brokers, lenders, attorneys and title officers all work the same deal, but today they coordinate
through email threads, shared drives and PDFs. This prototype puts the deal at the center and gives each
persona its own view of it, from sourcing through LOI, due diligence, capital raise, closing, asset
management and exit.

The product is the visible half. The other half, and honestly the more interesting part, is **how it gets
built**: almost all of the code here was written by a pipeline of tool-restricted Claude Code agents running
unattended, steered by me at the plan level and held to account by deterministic gates.

> **About this copy.** This is a public snapshot of a private working repo (May–June 2026, ~200 commits,
> 150+ merged PRs, 80+ factory-built Linear issues). History is squashed into one commit, and a few things
> were redacted: one document derived from real deal archives (real counterparties), personal paths, and
> contact details. Nothing else was changed.

---

## Why this exists (the intent)

I come from real estate syndication, and I'm not a career software engineer. I wanted to find out two things:

1. **Can a domain expert ship real software by directing agents instead of typing code?** Not a demo, but a
   tested, design-system-conformant app that keeps working as it grows.
2. **What does it take to make that reliable?** Agents are fast, but left alone they drift: they declare
   victory early, quietly skip tests, and optimize for whatever proxy you hand them. Most of the
   engineering in this repo goes into the *system around the agents* so they can't do that.

## The thinking (design principles you'll see everywhere)

- **The human steers the plan; agents execute; machines verify.** There is exactly one human gate (approving
  the story list for an epic). There is no human PR review. Instead, a PR merges only when tests, typecheck,
  lint, design-system conformance and an independent validator agent are all green.
- **Every sensor ends in an action.** A log nobody reads is not a control. Failures auto-heal, auto-file a
  ticket, or hard-block; they never just get written down.
- **Guard against Goodhart.** Per-story checks can saturate at 100% while the real goal drifts. So each
  multi-story epic gets a co-authored Definition of Done (`dod.yaml`) scored *after merge* by a fresh agent
  that didn't build it (see `eval-suite/` and the `outcome-evaluator`).
- **Liveness is not correctness.** "It renders" proves little. The regression spine has a console-error guard,
  route smoke tests, persona journeys, a coverage ratchet, and mutation testing (Stryker) to check that the
  tests actually catch bugs.
- **The design system is a hard gate.** UI may only use design-system tokens and primitives, and
  *computed-style* conformance tests assert the rendered values equal the real tokens. A missing component
  means "extend the design system first," never "improvise in the app."
- **Measure before you tune.** Model and effort choices (Opus vs. Sonnet, `high` vs. `xhigh`) are set per issue
  and justified by evals, not vibes.
- **Write down decisions as artifacts.** Every substantive change has a dated HTML plan in `plans/`, and
  post-mortems live next to them. The plans are the clearest record of *why* things are the way they are.

## How the three repos fit together

This is one of three repos that form a single system. Each lives in its own layer:

```
                 ┌──────────────────────────────────────────────┐
                 │  claude-harness       HOW agents behave      │
                 │  generic agents, factory orchestrator,       │
                 │  safety hooks, approval bridge (~/.claude)   │
                 └───────────────┬──────────────────────────────┘
                     installs into / governs every project
            ┌────────────────────┴─────────────────────┐
            ▼                                          ▼
┌────────────────────────────────┐      ┌────────────────────────────────┐
│  real-estate-deal-ecosystem    │ ◀──▶ │  llm-wiki-engine               │
│  WHAT gets built               │ asks │  WHAT agents know              │
│  product + its config/profile  │      │  ingest → compile → recall     │
│  (this repo)                   │ files│  research and decisions        │
└────────────────────────────────┘ back └────────────────────────────────┘
```

- **[claude-harness](https://github.com/dpledoux/claude-harness-public)**: the generic, project-agnostic layer.
  The seven factory agents, the orchestrator, safety hooks and the human-approval bridge are defined once and
  installed into `~/.claude`, so every project inherits them, and a fix there improves every project.
- **[llm-wiki-engine](https://github.com/dpledoux/llm-wiki-engine)**: a separate knowledge service. It ingests
  talks, papers and research, compiles them into a sourced, cross-linked wiki, and agents consult it
  *before* searching the web. Research done here gets filed back into it.
- **This repo**: only what's specific to this product. The harness reads two files to become concrete:
  `.claude/factory.config.json` (Linear wiring, paths) and `.claude/project-profile.yaml` (personas,
  buildable packages, design-system gate). Point the same harness at a different profile and it builds a
  different product unchanged.

The rule for where something belongs: *Would I want this verbatim in an unrelated project?* → harness.
*Is it a fact I'd look up, not a behavior?* → wiki. *Does it only make sense for this product?* → here.

## The factory in one paragraph

`/factory plan "<goal>"` decomposes a goal into Linear stories, and I approve the list. A Windows
Task Scheduler heartbeat wakes every 5 minutes and launches up to three detached Claude Code sessions,
each in its own git worktree, each driving one issue to merged: research → spec → build (backend then
frontend) → acceptance tests → independent validation → PR → gates → squash-merge → `Done`, which
unblocks dependents. Validator criticals loop back to the builder (max 3 cycles, then `Blocked` and a
Telegram ping). Every risky tool call passes through a vetting hook, and anything out of envelope escalates
to my phone. Ideas can also be dropped as Markdown files into `.claude/factory-inbox/` and walked away from.

## The product

| | |
|---|---|
| Stack | React 19 · Vite · TanStack Router + Query · Tailwind v4 · shadcn/ui · Zod · MSW (mock API) · TypeScript |
| Packages | `prototype/` (the app), `design-system/` (`@rede/design-system`, the visual source of truth), npm workspace |
| Stages | sourcing · underwriting · LOI · due diligence · capital raise · closing · asset management & exit |
| Personas | investor · broker · lender · attorney · title, each with an explicit visibility contract |
| Tests | ~76 unit/component suites, ~41 Playwright e2e specs, 33 computed-style conformance suites, mutation testing |

```bash
npm install          # builds the design-system lib on install
npm run dev -w prototype
npm test -w prototype
```

## Start here (for humans and agents)

| If you want… | Read |
|---|---|
| The agent front door (one hop to everything) | [`llms.txt`](llms.txt) · [`AGENTS.md`](AGENTS.md) |
| How the project is operated, in one page | [`CLAUDE.md`](CLAUDE.md) |
| The factory design | [`plans/2026-05-29-agent-factory.html`](plans/2026-05-29-agent-factory.html) |
| The three-system split | [`plans/2026-06-03-three-systems-decoupling.html`](plans/2026-06-03-three-systems-decoupling.html) |
| What went wrong, and the fix | [`plans/2026-06-12-factory-postmortem-and-redesign.html`](plans/2026-06-12-factory-postmortem-and-redesign.html) |
| The regression spine | [`plans/2026-06-05-regression-spine-self-healing-tests.html`](plans/2026-06-05-regression-spine-self-healing-tests.html) |
| Outcome evals / Definition of Done | [`eval-suite/`](eval-suite/) · [`plans/2026-06-12-outcome-loop-build-plan.html`](plans/2026-06-12-outcome-loop-build-plan.html) |
| Product thinking | [`product/`](product/) (PRDs, personas, strategy) · [`docs/domain/`](docs/domain/) |
| The intent contract (what each persona may see) | [`prototype/documentation/`](prototype/documentation/) |
| Factory scripts (heartbeat, health checks, gates) | [`.claude/scripts/`](.claude/scripts/) · [`.claude/hooks/`](.claude/hooks/) |
| A map of the codebase | [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md) |

## Honest status

- The backend is **mocked** (MSW with Zod-validated shapes). There's no real persistence or auth yet. That's
  deliberate: the prototype validates workflow and persona visibility before committing to infrastructure.
- Market validation with real syndicators was deferred until after the first build. That risk is documented in the PRD.
- The factory is Windows-first (PowerShell + Task Scheduler) with a WSL gate daemon. It's a working system, not a packaged product.

## License

MIT, see [LICENSE](LICENSE).
