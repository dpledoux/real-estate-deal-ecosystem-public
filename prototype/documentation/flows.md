# flows.md — deal-lifecycle trust boundaries

The journeys where permissions and side effects actually execute. This is a security/operations map, **not** a feature spec — a flow that doesn't touch visibility, data integrity, or a trust boundary doesn't belong here. Pairs with `permissions.md` (the matrix) for the **implementation-validator**.

## The one trust boundary

```
GET /api/deals/:id  (MSW handler: src/mocks/handlers/deals.ts)
        │  returns the FULL canonical Deal graph (all parties, all commitments, all docs)
        ▼
projectDeal(deal, viewer)  ──►  ProjectedDeal  ──►  components render what they receive
        ▲
   the viewer ({role, partyId})  ← currently from the in-app PersonaSwitcher ("view as")
```

**The crossing that matters:** the raw `Deal` contains every persona's data; the **projection** is what makes it safe per-viewer. Today the projection runs **client-side** (the worker returns the full graph, the browser projects it). In production this is the **browser→server** boundary: the server must return only the projected view, and must derive `viewer` from the **session**, never from a client-supplied value. Any flow that sends the raw graph to the client, or trusts a client `viewer`, is a Critical.

## Lifecycle stages (each has a `projectDealFor<Stage>` extending `projectDeal`)

`sourcing → LOI → DD → closing → asset management → exit` (`project-profile.yaml`).

| Stage | Projection | Permission-relevant side effects / boundaries |
|---|---|---|
| Sourcing / LOI | `projectDealForSourcing`, `projectDealForLoi`, `projectDealForSourceLOI` | OM/property docs gated by `document.visibility`; broker sees sourcing surface, not equity-raise or underwriting. |
| Due Diligence | `projectDealForDd` | the document vault — `visibility` + `visibleToPartyIds` per doc; blocking items; an uploaded doc's visibility set is the load-bearing decision (wrong set = cross-persona leak). |
| Underwriting | `projectDealForUnderwriting` | `sdaModel` versions: sponsor=all, lender=lender-underwriting only, others=none. The highest-value confidentiality boundary. |
| Capital Raise | `projectDealForCapitalRaise` | **LP isolation** — each LP sees only their own commitment/ledger row; the LP commitment ledger must never aggregate across LPs for an LP viewer. |
| Closing | `projectDealForClosing` | closing checklist, title status, lender conditions, recording — attorney/title/lender each see their slice via task/document `visibility`. |
| Asset Mgmt / Exit | `projectDealForAMExit` | distributions, NOI, lender covenant; distribution queue is LP-private per the same commitment rule. |

## Side effects that cross a boundary (audit these)

- **Document upload** → sets `visibility` (+ optional `visibleToPartyIds`). The visibility decision *is* the access-control decision; a default-wide visibility is a leak.
- **Capital commitment** → LP-private; reads/writes must filter by `lpPartyId === viewer.partyId`.
- **AI agent action** → its visibility is **derived** from its output document's visibility (`filterAgentActions`); never surface an action whose output the viewer can't see.

## Current-state honesty

The projection model is clean and the single chokepoint makes the system auditable — well-built. The open risk is structural, not a current bug: **client-side projection** means the safety depends on the (mock) backend not over-returning; when a real backend lands, the projection + session-derived `viewer` must move server-side. Flag any step that assumes the client can be trusted to filter.

> Generated 2026-06-08 from the `projectDealFor*` suite + `deals.ts`. Keep current as stages/projections change; `/document-app` regenerates it.
