# permissions.md — the standing persona-visibility contract

The durable, code-derived contract the **implementation-validator** checks **every** issue against (not just the per-story brief). It documents *what each persona may see* as actually **enforced in code**. Be brutally honest about current state: where a rule is documented here but not enforced, that gap is a Critical finding.

## The single enforcement surface

> **`prototype/src/lib/projectDeal.ts` — `projectDeal(deal, viewer)` is the only enforcement surface.** Components **never** branch on `viewer.role`; they render exactly what the projection returns (`prototype/src/CLAUDE.md` → "Role-gating: the projection is the only enforcement surface"). Per-stage projections (`projectDealFor{Sourcing,Loi,Dd,Underwriting,CapitalRaise,Closing,AMExit}.ts`) extend it.

This is the chokepoint to audit. **Any new surface that reads the raw `Deal` (or a fixture/handler) instead of going through a projection is a persona-visibility risk** — that is the #1 thing to catch.

- **Roles** (`schemas/Role.ts`): `sponsor`, `lp`, `broker`, `lender`, `attorney`, `title`. (The product "investor" persona is `sponsor` + `lp` in code.)
- **Viewer** = `{ role, partyId }` — `partyId` matters for `lp` (each LP is isolated to their own party).

## The visibility matrix (as enforced by `projectDeal`)

| Resource | sponsor | lp | broker | lender | attorney | title |
|---|---|---|---|---|---|---|
| `targetEquityRaise` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `integrations` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `sdaModel` (underwriting model) | ✅ all | ❌ | ❌ | ⚠️ lender-underwriting versions **only** | ❌ | ❌ |
| `capitalCommitments` | ✅ all | ⚠️ **own only** (`lpPartyId === partyId`) | ❌ | ❌ | ❌ | ❌ |
| `parties` | all | sponsors + **own row only** | all **except LPs** | all except LPs | all except LPs | all except LPs |
| `documents` | `d.visibility.includes(role)` **and** (if set) `viewer.partyId ∈ d.visibleToPartyIds` | same rule | same | same | same | same |
| `tasks` | `t.visibility.includes(role)` | same | same | same | same | same |
| `aiAgentActions` | ✅ all | only actions whose `outputDocumentIds` include a **visible** document | same | same | same | same |

## Load-bearing invariants (validate every issue against these)

1. **LP isolation** — an `lp` viewer sees **only their own** capital commitment and their own party row; **never** another LP's commitment, party, or documents. (`filterCapitalCommitments`, `filterParties`, `visibleToPartyIds`.)
2. **Underwriting confidentiality** — only `sponsor` sees the full `sdaModel`; `lender` sees lender-underwriting versions only; `lp`/`broker`/`attorney`/`title` see **none**.
3. **Equity-raise confidentiality** — `broker`/`lender`/`attorney`/`title` never see `targetEquityRaise`.
4. **Integrations** — only `sponsor`.
5. **Document/task gating** — never widen beyond the resource's own `visibility` array (and `visibleToPartyIds` for documents).
6. **Derived-data follows source** — an AI agent action must not leak to a viewer who can't see its output document.

## How to audit a change against this contract

For any issue touching `src/lib/**`, `src/mocks/**`, or a feature that renders deal data: confirm it reads through `projectDeal` / a `projectDealFor*` (not the raw `Deal`); confirm no new field bypasses the matrix; for each invariant above, find the enforcing line (file:line) — a documented invariant with no enforcement point is **Critical**. Name attacker→victim (e.g. *lp-A → sees lp-B's commitment*); refute only if the sole victim is the actor's own data.

## Current-state honesty

- Enforcement is centralized and tested (`projectDeal.test.ts`, the `projectDealFor*.test.ts` suite) — this is well-built; say so.
- The prototype is **MSW-backed**: `projectDeal` runs **client-side** today. In production it must run **server-side** (the browser→server trust boundary is currently mocked). Flag any design that would make a real backend trust a client-supplied `viewer`.

> Maintained as the system grows. Generated 2026-06-08 from `projectDeal.ts` + `project-profile.yaml`. Keep it current when the projection changes — `/document-app` (product-discovery's documentation skill) regenerates it.
