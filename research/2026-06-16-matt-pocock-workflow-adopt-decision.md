# Research: Matt Pocock's whole AI-coding workflow — adapt-a-part vs take-the-whole decision (Wave-3 P4a gate)
- Status: settled (decision reached; P4b unblocked)
- Last updated: 2026-06-16
- Slug: matt-pocock-workflow-adopt-decision

> **Why this doc exists.** Owner instruction (2026-06-16): "Don't go too fast here. Matt Pocock's work needs deep research and careful consideration. We've been bitten before adapting *parts* of a system rather than just taking the whole system." This is the Wave-3 **P4a research gate** — it must produce a *written* adapt-a-part-vs-adopt-the-whole decision before P4b builds the `/epic-kickoff` DoD-elicitation step. See [[feedback-adopt-whole-not-parts]], plans/2026-06-16-factory-wave3-leaner-topology-hillclimbing.html.

## Research questions
1. What is Pocock's WHOLE workflow end-to-end, and how does each part map onto OUR factory? — ANSWERED
2. grill-me vs grill-with-docs: which is the codebase-correct reference, and what exactly does grill-with-docs add? — ANSWERED
3. What is his GitHub system (sandcastle / evalite / software-factory) — is there a "whole system" we should take rather than adapt a part? — ANSWERED
4. THE DECISION: for the `/epic-kickoff` DoD-elicitation step, adapt-a-part or adopt-the-whole? With the difference-first deltas (what does he do DIFFERENTLY than our current elicitation)? — ANSWERED
5. What else of his must we NOT lose once this wave ships (the follow-on queue)? — ANSWERED

## Findings

### Q1: The whole workflow, mapped to our factory
- **Answer:** Pocock's "Claude Code for Real Engineers" is a 7-phase pipeline — **Idea → Research (optional) → Prototype (optional) → PRD → PRD→issues (Kanban DAG) → Execution loop (Ralph) → Code review → QA** — with each phase encoded as a tiny **skill** (grill-me, write-a-PRD, PRD→issues, TDD, improve-codebase-architecture, prototype, handoff, review, zoom-out). The throughline: "20 years of software fundamentals matter *more* in the AI age" — the agent is an amnesiac fleet, so you win on **process, codebase quality (deep modules), and feedback loops**, not typing. The wiki already maps this to us: *"grill-me → PRD → issues maps onto the factory's story/spec stage; the Ralph loop / Sandcastle maps onto the builders."* So his system and ours are the **same pipeline shape** at different scales (solo-dev vs our multi-issue Linear factory). Confidence: **High**.
- **Sources:** `wiki/compiled/domains/engineering/claude-code-engineering-workflow.md`; `wiki/compiled/people/matt-pocock.md`; `wiki/compiled/concepts/grill-me.md`.

### Q2: grill-me vs grill-with-docs (the codebase-correct reference)
- **Answer:** Pocock's own rule of thumb: **no codebase → grill-me; existing codebase → grill-with-docs.** grill-me is a 3-sentence skill — *"Interview me relentlessly about every aspect of this plan until we reach a shared understanding. Walk down each branch of the design tree, resolving dependencies between decisions one by one. If a question can be answered by exploring the codebase, explore the codebase instead."* **grill-with-docs** keeps that interview core and adds two durable layers it reads + updates as you go: **(1) a `context.md` ubiquitous-language glossary** (challenges fuzzy terms, cross-references code, sharpens naming — scale to a context *map* for a monorepo) and **(2) ADRs** (architecture decision records for the non-obvious, hard-to-reverse decisions). It also avoids the `ask_user_question` tool on purpose (not calling a tool is more token-efficient). We HAVE a codebase → **grill-with-docs is the correct reference; assuming grill-me would adapt a superseded part** (this is the exact trap the owner flagged, and the wiki already caught it). The **9 documented grilling failure-modes** are first-class build guardrails: ungrillable high-fidelity Qs hand off to a prototype (not the interview); manage scope so you don't exhaust the smart zone (~120k tokens); document shared language; grilling needs a **capable/frontier model** (it leans on parametric knowledge), implementation can be cheaper. Confidence: **High**.
- **Sources:** `wiki/compiled/concepts/grill-me.md` (full skill text, the 9 failure modes, the grill-with-docs successor); `wiki/compiled/domains/engineering/claude-code-engineering-workflow.md`.

### Q3: His GitHub system — is there a whole to take?
- **Answer:** He ships THREE AI-coding repos (all built by his own AFK agents): **`mattpocock/sandcastle`** (MIT, `@ai-hero/sandcastle`) — explicitly *"a primitive, not a full factory"*: the sandbox **execution layer** (Docker/Podman/Vercel-Firecracker; `sandcastle.run()`; worktree mgmt; branch strategies head/merge-to-head/branch; commits patched back to host). Its bundled `simple-loop` / `sequential-reviewer` / `parallel-planner` are *scaffolded example templates, not built-in pipeline* — you compose workflows in JS. **`mattpocock/evalite`** — a TypeScript eval-runner ("vitest for evals"). **`mattpocock/software-factory`** — his full AFK factory, **currently PRIVATE (404)**. **Verdict: there is no turnkey "whole factory" of his to adopt** — sandcastle is just the sandbox primitive (which **we already cover** with out-of-repo git worktrees + the WSL local-gate; cf. the firstmate verdict — *lift the shape, not the runner*), software-factory is unavailable, and evalite is an eval-runner (a P7/factory-evals candidate, not an elicitation input). So the only directly-relevant *whole sub-system* for the elicitation step is **grill-with-docs** (interview + context.md + ADRs). Confidence: **High** (sandcastle README fetched; software-factory 404 confirmed; evalite from his X post + search).
- **Sources:** https://github.com/mattpocock/sandcastle (README, fetched); https://github.com/mattpocock/software-factory (HTTP 404 — private); https://x.com/mattpocockuk/status/2048159313357598989 (lists evalite/sandcastle/software-factory as AFK-shipped); WebSearch 2026-06-16.

### Q4: THE DECISION — adapt the discipline, re-target the output (NOT a naive part-grab, NOT wholesale)
- **Answer: ADOPT grill-with-docs's whole elicitation sub-system, re-targeted to our output.** The reasoning is difference-first:
  - **The load-bearing delta: his grill elicits a PRD; our `/epic-kickoff` elicits a measurable DoD.** Pocock's grill → write-PRD produces a **destination spec** (user-visible behavior / end-state). Our elicitation must produce a **`dod.yaml` of falsifiable, machine-or-evaluator-checked success criteria** (the *eval*, gated by `dod-lint`) — "the eval is the PRD" + "the eval is the durable moat" (wiki `evals.md`). Same **interview discipline**, *different artifact*. So **naively adopting grill-me/grill-with-docs verbatim would give us a PRD-elicitor, not a DoD/eval-elicitor** — the wrong output. And naively grabbing just "grill-me" would adopt a superseded part. Both failure modes are avoided by understanding the whole system and where ours *legitimately* differs.
  - **What we ADOPT (the whole elicitation sub-system):** (1) the **relentless one-at-a-time interview** + the **design-tree walk** (Brooks) resolving dependencies before committing; (2) the **9 failure-modes as guardrails** (scope mgmt, ungrillable→prototype, document-shared-language, capable model for the interview); (3) **grill-with-docs's durable layer** — a **`context.md` ubiquitous-language glossary + ADRs** — which is a **genuine gap we have today** (our DoD lives in `dod.yaml` but we have no persistent shared-language/decision record feeding it); (4) the **token-efficiency** posture (converse, don't over-use a question tool).
  - **What we RE-TARGET / ADD (where ours rightly differs):** the interview's *output* is **measurable DoD criteria**, each owned by a machine test or a named evaluator rubric (so `dod-lint` passes), **PLUS our anti-Goodhart saturation probe** ("what would let this pass the test but still be wrong?") — which his PRD-grill does **not** have, and which is the part that makes the hill the *right* hill.
  - **What we do NOT adopt:** his write-PRD→Kanban→Ralph→review→QA *pipeline* (we just built our own lean factory in P2; sandcastle's sandbox layer is covered by our worktrees). This is correctly **out of scope for P4b** — P4b is only the elicitation step.
- **Verdict: GREEN to build P4b** as `grill-with-docs`-patterned DoD co-authoring (interview + context.md/ADR durability) **re-targeted to measurable DoD criteria + the saturation probe**, on a capable model, with the 9 failure-modes as guardrails. This is "take the whole *elicitation* sub-system, adapted at the output seam where our goal genuinely differs" — not a part-grab. Confidence: **High**.
- **Sources:** `wiki/compiled/concepts/grill-me.md`; `wiki/compiled/concepts/evals.md` (eval-is-PRD, durable-moat); plans/2026-06-12-outcome-loop-build-plan.html (M1 dod.yaml + dod-lint + /epic-kickoff); the Wave-3 plan §P4.

### Q5: Follow-on queue — what NOT to lose once this wave ships
- **Answer:** Queue these for separate evaluation (owner: "don't lose sight of all he has"):
  1. **`mattpocock/evalite`** (TS eval-runner) → evaluate against our `factory-evals` + `dod-lint` + `eval-suite/run-model-eval.mjs` (P7-adjacent; possible eval-authoring ergonomics win). **Highest-value follow-on.**
  2. **`mattpocock/software-factory`** (private now) → watch for public release; difference-first compare to our lean factory once visible.
  3. **`mattpocock/sandcastle`** (MIT) → design-reference for the sandbox layer only (we already have worktree isolation); revisit only if we ever need Docker-grade isolation or a non-Windows runner.
  4. **The broader skill suite** not yet in our harness — `improve-codebase-architecture` (weekly deep-module RFC), `handoff` (session compaction → disposable md), `prototype` (throwaway spikes for ungrillable Qs), `zoom-out` (ELI5 companion to keep the non-dev the decision-maker — **directly relevant to Donovan-as-non-dev elicitation**).
  5. **Total TypeScript craft** (`typescript-type-system-mastery`) — reference for our TS-strict prototype.
- Confidence: **High**.
- **Sources:** WebSearch 2026-06-16 (repo list); `wiki/compiled/people/matt-pocock.md` (skill suite inventory).

## Open threads
- `software-factory` is private — re-check periodically; it's the one piece that could change the "no whole factory to adopt" verdict.
- `evalite` deserves its own difference-first mine vs our eval stack (separate task, P7-adjacent) — not a P4b blocker.
- The `zoom-out` ELI5 skill is a strong candidate to pair with the DoD interview for a non-dev owner — consider folding into P4b's design (keeps the human the decision-maker, not a rubber-stamp).

## Sources consulted
- `wiki/compiled/concepts/grill-me.md` — full grill-me text, 9 failure modes, grill-with-docs successor (context.md + ADRs), the full workflow table.
- `wiki/compiled/domains/engineering/claude-code-engineering-workflow.md` — 7 phases, skill suite, Sandcastle/Ralph, "Relationship to the factory".
- `wiki/compiled/people/matt-pocock.md` — the hub + skill-suite inventory.
- `wiki/compiled/concepts/evals.md` — eval-is-the-PRD, eval-as-durable-moat (the output-seam difference).
- https://github.com/mattpocock/sandcastle — MIT sandbox primitive ("a primitive, not a full factory").
- https://github.com/mattpocock/software-factory — HTTP 404 (private).
- https://x.com/mattpocockuk/status/2048159313357598989 — evalite/sandcastle/software-factory shipped via AFK agents.

## Session log
- 2026-06-16: Fresh topic. Framed Q1–Q5. Wiki Pass 1 (grill-me, claude-code-engineering-workflow, matt-pocock, evals — read fully this session). GitHub gather: sandcastle README (MIT, primitive-not-factory), software-factory (404/private), evalite (eval-runner, queued). Reached the decision: ADOPT grill-with-docs's whole elicitation sub-system, re-targeted at measurable DoD criteria + the anti-Goodhart saturation probe (not a grill-me part-grab, not the wholesale PRD pipeline). P4b GREEN. Settled.
