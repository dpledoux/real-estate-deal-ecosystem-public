# Spike: "docs → durable skill memory that survives compaction"

**Date:** 2026-06-02
**Author:** dev-system
**Source idea:** Skill_Seekers / polydao thread — convert arbitrary docs into reusable, auto-loaded "skill memory" so you "stop repeating context and start packaging expertise" (see `C:\AI Projects\ideas\2026-06-01-agentic-excellence\01-polydao-skills-ecosystem.md`, items 17 & 28).
**Question:** Does this pattern add anything over what we already run — file-based auto-memory + the graphify knowledge graph — and if so, what's the smallest concrete pipeline?

## What we already have

| System | Location | What it does | Loading model |
|---|---|---|---|
| Auto-memory | `%USERPROFILE%\.claude\projects\C--AI-Projects-real-estate-deal-ecosystem\memory\` | One durable FACT per file (`project-*`, `feedback-*`, `reference-*`) + `MEMORY.md` index | Index loaded **every session**; individual files read on demand |
| graphify | `graphify-out/` (`graph.json`, `wiki/`, `GRAPH_REPORT.md`) | CODE structure: god nodes, communities, cross-file edges | Queried on demand via `graphify query/path/explain` |
| Domain docs | `docs/domain/*.md` (`glossary`, `deal-lifecycle`, `personas`, `artifacts-by-stage`) | Real-estate KNOWLEDGE, prose | Pulled in by the `domain-real-estate` skill / read on demand |

So we already cover three of the four cells the Skill_Seekers idea claims: durable facts (memory), code structure (graphify), and domain knowledge (`domain-real-estate` skill). The pattern is **not** a greenfield capability for us.

## What is genuinely NEW

Two things the existing trio does *not* do well:

1. **Compaction survival as a guarantee.** Auto-memory survives across *sessions* but its individual fact-files are read on demand — mid-session, after a compaction, the model can lose a doc it read 40 turns ago and won't re-read it unless prompted. A **skill** is re-surfaced by the router whenever its description matches, so its read-first table re-pulls the canonical docs *after* a compaction. That's a real gap-closer for long autonomous `/goal` runs (exactly our factory's failure surface).
2. **Packaged, routable expertise.** A skill bundles "here's the doc set + here's exactly what to extract + here's the output shape" behind a description that *routes on trigger phrases*. Memory facts don't route on user phrasing; graphify only answers code questions. For a prose doc-set (domain, future RFC/PRD corpora) a skill is the better carrier.

The *honest* delta is narrow: **router-triggered re-loading of a curated doc set, surviving compaction.** Everything else overlaps.

## Overlap / duplication risk

- **vs. memory:** High risk of two sources of truth if a skill *copies* doc content. A fact lives in one place today; a Skill_Seekers-style skill that inlines doc prose would fork it. Mitigation: the skill must **point at the docs (read-first table), never paste them.**
- **vs. graphify:** Low overlap — graphify is code AST, this is prose. They're complementary, not competing.
- **vs. `domain-real-estate` skill:** **Direct overlap.** We already have a skill that fronts `docs/domain/*`. A generic "docs→skill" tool would, on its first run, essentially regenerate `domain-real-estate`. That's the tell: we've already hand-built the highest-value instance.

## Verdict: ADAPT (not adopt, not reject)

Reject the *tool* (`Skill_Seekers` as an import) — it's an unvetted third-party repo and would need the new `skill-security-auditor` gate before we'd run it, for a pattern we can implement in ~30 lines. Adopt the *pattern*, narrowly, where it beats memory: **a router-triggered, read-first skill over a curated prose doc-set, that re-pulls canonical files after compaction and never inlines their content.**

We already proved the pattern works once (`domain-real-estate`). The spike's only real recommendation is to make that pattern **repeatable and explicit**, not to import anything.

## Proposed pipeline (one, concrete)

A tiny **`docs-to-skill`** authoring convention (a checklist/snippet, not an imported binary):

1. **Input:** a curated doc set (e.g. `docs/domain/*.md`, or a future `engineering/rfcs/*`).
2. **Generate** a `SKILL.md` whose:
   - `description` carries the real trigger phrases for that knowledge area + a boundary (Law 1/2),
   - body is a **read-first table** (`Source | Path | What to extract`) pointing at the source files — **links, not copies** (Law 4),
   - body has an output template + one worked example (Laws 5/6).
3. **Never inline doc prose.** The skill's job is to *route to and re-pull* the docs after compaction, keeping memory as the single source of truth for facts and the docs as the single source for knowledge.
4. **Pilot = re-derive `domain-real-estate` under this convention** to confirm the convention produces what we already hand-wrote; then apply it to the next prose corpus (likely PRDs/RFCs once enough exist).

**Cost/benefit:** ~30 lines + a checklist; benefit is bounded to long-run compaction survival for prose knowledge. Worth doing *only* when a second doical doc-set exists to justify a reusable convention — until then, hand-authoring one more skill (as we did for domain) is cheaper than the tool. **Recommend: defer the pipeline, keep the convention noted, revisit when a second prose corpus appears (e.g. ≥3 PRDs).** This matches the deferred-items gating in `factory-retro`.
