---
name: prd-writer
description: Write a Product Requirements Document for a feature in this multi-persona real estate deal ecosystem. Adapted from team-os PRD format with explicit per-persona scoping. Use for any feature that crosses persona boundaries or introduces new surface area. The product-discovery brain composes this at convergence and runs the adversarial-gate (red-team + pre-mortem) before sign-off.
---

# prd-writer

## Philosophy & when to use

A PRD is a forcing function for clarity. It exists to surface assumptions BEFORE engineering burns cycles building the wrong thing. In a multi-persona product, the most common cause of rework is: "we built it for the investor lens but the broker can't use it." This format prevents that by making per-persona implications explicit.

**Invoke when:**
- A new feature is being scoped (start of `/new-feature`).
- A feature's scope is being revisited.
- The user uses words like "PRD," "spec," "requirements," or describes a new feature in any detail.

**Skip when:**
- The work is a bug fix (use `bug-investigation` instead).
- The work is purely technical with no user-visible change (use `engineering-plan` directly).

## Structural rules

PRD files MUST include these sections in this order:

1. **Frontmatter (markdown links, not YAML)** — cross-refs to RFC, plan, mockups, persona files
2. **Problem** — what's broken or missing for users today (≤3 sentences)
3. **Target personas** — which of the 5 are primary, secondary, or out-of-scope, with one-liner on what each gets from it
4. **User stories** — "As a {persona}, I {goal}, so that {outcome}" — at least one per primary persona
5. **Success metrics** — quantifiable signals that the feature is working (NOT just "shipped")
6. **Scope: in** — what we ARE building, bullet list
7. **Scope: out** — what we are NOT building (the most important section)
8. **Open questions** — explicit unknowns; each should have an owner and a "needed by" date
9. **Risks** — what could go wrong; mitigation column
10. **Cross-persona implications** — for each non-primary persona, how does this change THEIR experience? (Often "no change" — but state it explicitly.)
11. **Assumptions & Risks (steelman-attacked)** — run the `adversarial-gate` skill (red-team the load-bearing claims + pre-mortem) before sign-off and record its output here: the load-bearing claims with "fails if / cheapest test / kill criterion", and the launch-blocking Tigers with owner + date. Any surviving leap of faith routes to an experiment (`design-experiments`) before the feature is committed to the backlog. A PRD that hasn't passed the gate is not approved.

> **Convergence note:** when the `product-discovery` brain reaches this skill, §5 metrics must be **SMART** (baseline → target → date), §7 (Scope: out) carries the non-goals, and §11 is mandatory — the gate is the last step before `write-stories` emits the backlog to the factory seam.

## Persona scoping rule

Every PRD MUST address all five personas in §3 (Target personas) AND §10 (Cross-persona implications). The five:

- **Investor** — capital allocator; underwrites and tracks deals from a returns perspective
- **Broker** — deal originator; manages pipeline and client relationships
- **Lender** — capital provider; underwrites loans and tracks portfolio risk
- **Attorney** — legal facilitator; drafts/reviews docs, manages closing checklist
- **Title** — closing operator; manages title search, escrow, and recording

Mark each as **Primary**, **Secondary**, **N/A**, or **Hidden** (the feature changes their data view even if they don't directly interact with the surface).

## Naming & storage

- File path: `product/PRDs/{product-area}/{feature-name}-prd.md`
- Slug: lowercase, hyphenated.
- Add entry to `feature-index.yaml` immediately after creating.

## Worked example outline

```markdown
---
**Related RFC:** [`engineering/rfcs/deal-room/document-vault-rfc.md`](...)
**Related plan:** [`engineering/plans/deal-room/document-vault.md`](...)
**Mockup:** [`design/mockups/deal-room/document-vault.html`](...)
---

# Document Vault — PRD

## Problem
Deals stall at closing because docs are scattered across email, DocuSign, and shared drives. No persona has a single source of truth.

## Target personas
| Persona | Role | What they get |
|---|---|---|
| Investor | Primary | One place to find every doc tied to a deal in DD |
| Broker | Primary | Send/receive docs without leaving the deal context |
| Attorney | Secondary | Pull final versions of legal docs for closing checklist |
| Lender | Hidden | Lender views deal docs read-only; no UI change but data visible |
| Title | N/A | No direct involvement (Phase 2) |

## User stories
- As an **investor**, I see every doc for a deal grouped by stage, so that I can complete DD without chasing files.
- As a **broker**, I drop a doc into the vault and tag it with stage + visibility, so that the right people see it without manual sharing.
- As an **attorney**, I export the closing-stage doc set as a zip, so that I have a clean record for the file.

## Success metrics
- 80% of active deals have ≥3 docs in the vault within 14 days of launch.
- Time-to-find a doc (from broker's perspective) drops from 4 minutes to <30 seconds (self-reported).
- 0 deals stall at closing due to "can't find the doc X" in the first 30 days.

## Scope: in
- ...

## Scope: out
- ...

## Open questions
| Question | Owner | Needed by |
|---|---|---|
| Do we support version history in v1? | PM | before RFC |

## Risks
| Risk | Severity | Mitigation |
|---|---|---|
| Storage costs balloon if users upload originals | Med | Cap at 50MB/doc; defer to S3 later |

## Cross-persona implications
- **Lender:** sees the vault read-only in the deal sidebar; their existing portfolio view doesn't change.
- **Title:** unaffected this release; will be added in v2 once their workflow is mapped.
```

## Quality checklist

Before publishing:

- [ ] All five personas addressed in §3 with explicit primary/secondary/N/A/hidden labels.
- [ ] §10 (Cross-persona implications) is NOT empty — even "no change" must be stated.
- [ ] At least one user story per Primary persona.
- [ ] Each success metric is quantifiable (number, time, percentage) — not "improve" or "better."
- [ ] §7 (Scope: out) is at least as long as §6 (Scope: in). If it's not, scope is too vague.
- [ ] Every open question has an owner AND a "needed by" date.
- [ ] Every risk has a mitigation column.
- [ ] Frontmatter cross-refs are valid relative paths.
- [ ] Entry added to `feature-index.yaml`.

## Anti-patterns

- ❌ "Requirements: the feature should be intuitive and modern." → Not a requirement.
- ❌ Listing only the primary persona, treating others as afterthought.
- ❌ Stuffing implementation details into §6 (Scope: in) — that's the RFC's job.
- ❌ Vague success metrics like "users will love it."

## Related

- Agent: `product-manager` owns this skill.
- Composes with: `customer-call-summary` (input), `engineering-plan` (downstream), `persona-empathy` (validation).
- Reference: team-os example repo at `C:\AI Projects\team-os-example-repo\product-development\product\PRDs\`.
