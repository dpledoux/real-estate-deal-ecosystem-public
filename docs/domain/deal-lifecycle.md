# Deal Lifecycle

The stages a commercial real estate deal moves through, what happens in each, who's involved, and what artifacts are produced.

**Last updated:** 2026-05-24

---

## The six stages

```
sourcing → LOI → DD → closing → asset-mgmt → exit
```

Each stage has gating criteria; deals can fall out of any stage. Time-in-stage is a key health metric.

Note: The lifecycle can be drawn as a wheel. Exit mirrors sourcing/LOI/closing from the SELLER side — when the Sponsor lists the asset, a new buyer's deal begins at Stage 1.

---

## Stage 1: Sourcing

**Goal:** Identify a property worth pursuing.

**Owner:** Broker (sell-side) or Sponsor (buy-side direct sourcing).

**Typical duration:** Variable — weeks to months. Deals can sit in sourcing indefinitely.

**Personas active:**
- **Broker** — Primary. Marketing the property; identifying interested buyers.
- **Sponsor** — Primary. Evaluating opportunities against acquisition criteria.
- Others — N/A at this stage.

**Artifacts produced:**
- Offering Memorandum (OM)
- Initial financial summary
- Tour notes / site visit photos
- Indication of interest (IOI) — informal expression before LOI

**Gating criteria to move to LOI:**
- Sponsor decides to formally offer.
- Broker confirms seller is open to engagement.

**Health signal:** Cap rate vs. market comps; days since OM circulated.

---

## Stage 2: LOI (Letter of Intent)

**Goal:** Agree on key deal terms before binding contract.

**Owner:** Both parties' principals; brokers facilitate.

**Typical duration:** 1–4 weeks of back-and-forth.

**Personas active:**
- **Sponsor** — Primary. Negotiating terms.
- **Broker** — Primary. Mediating.
- **Attorney** — Secondary. May review LOI but limited role pre-PSA.
- **Lender** — N/A (financing not yet formally engaged).
- **Title** — N/A.

**Artifacts produced:**
- Signed LOI
- Initial EMD deposited into escrow (sometimes)

**Gating criteria to move to DD:**
- LOI signed by both parties.
- EMD deposited (if structured pre-DD).

**Health signal:** Days since LOI sent; number of LOI revisions.

---

## Stage 3: DD (Due Diligence)

**Goal:** Verify property, financials, title, and condition. Decide whether to close or walk.

**Owner:** Buyer (Sponsor), with broker support.

**Typical duration:** 30–60 days for commercial.

**Personas active:**
- **Sponsor** — Primary. Coordinating DD; making the go/no-go decision.
- **Broker** — Primary. Facilitating seller responses.
- **Lender** — Primary. Underwriting the loan in parallel; lender DD overlaps with buyer DD.
- **Attorney** — Primary. Reviewing legal docs, drafting PSA.
- **Title** — Secondary. Issuing title commitment.

**Artifacts produced:**
- Inspection reports (structural, mechanical, roof)
- Phase I environmental (Phase II if Phase I flags issues)
- Survey
- Title commitment
- Audited or reviewed financials (rent roll, T-12, etc.)
- Lender's term sheet
- Draft PSA

**Gating criteria to move to closing:**
- All DD items satisfied (no killer findings).
- Lender commitment in hand.
- Final PSA signed.

**Health signal:** Days remaining in DD period; outstanding DD items.

---

## Stage 4: Closing

**Goal:** Legal transfer of ownership.

**Owner:** Attorney + Title company.

**Typical duration:** Days, not weeks. The "closing" is the event after DD wraps.

**Personas active:**
- **Attorney** — Primary. Drafting/reviewing closing docs.
- **Title** — Primary. Coordinating signing, recording, escrow disbursements.
- **Lender** — Primary. Funding the loan.
- **Sponsor** — Secondary. Signing as buyer; wiring equity.
- **Broker** — Secondary. Receiving commission.

**Artifacts produced:**
- Final signed PSA
- Deed (recorded post-closing)
- Settlement Statement (HUD-1 / ALTA)
- Loan documents (note, mortgage/deed of trust)
- Insurance binders (COI)
- Title insurance policy

**Gating criteria to move to asset-mgmt:**
- Deed recorded.
- Funds disbursed.
- Closing binder assembled and distributed.

**Health signal:** Days from PSA to closing target; outstanding closing checklist items.

---

## Stage 5: Asset Management

**Goal:** Operate the property to deliver the investment thesis (NOI growth, value-add execution, exit timing).

**Owner:** Sponsor (or their asset manager).

**Typical duration:** Years (5–7 typical hold for commercial).

**Personas active:**
- **Sponsor** — Primary. Owning and operating the asset; reporting to LPs.
- **Property manager** (not yet a persona in this product) — Day-to-day operations.
- Others — N/A unless refinancing (Lender re-engages) or selling (Broker, Attorney, Title re-engage).

**Artifacts produced:**
- Monthly / quarterly financial reports
- Annual budgets
- Capital improvement plans
- Lease abstracts (new tenants)
- Loan covenant compliance certificates

**Gating criteria to "exit":**
- Sale or refinance decision triggered (typically based on hold period, market timing, or covenant pressure).
- Property re-enters Stage 1 from the seller side, in parallel with a new buyer's Stage 1.

---

## Stage 6: Exit

**Goal:** Sell or refinance the property to return capital to LPs.

**Owner:** Broker (listing broker for the sale) + Sponsor.

**Typical duration:** Weeks to months. Exit timeline is typically set during Sourcing — the hold period assumption in the SDA shapes when the Sponsor begins marketing. A sale process can take 30–120 days from listing to close; a refinance can close in 30–60 days.

**Personas active:**
- **Broker** — Primary. Running the listing process, marketing to buyers, negotiating on Sponsor's behalf.
- **Sponsor** — Primary. Making the sale/refinance decision; approving terms; executing LP distributions.
- **Attorney** — Secondary. Reviewing sale docs (PSA from the seller side), entity-level resolutions.
- **Lender** — Secondary (if refinancing) or N/A (if selling). Refinance re-engages the lender cycle at DD; sale triggers loan payoff.
- **Title** — Secondary. Recording the deed post-sale; same role as Stage 4, now on the seller side.

**Artifacts produced:**
- New LOI/PSA (Sponsor is now the seller, not the buyer)
- Final audited financials (required by buyer's lender)
- Settlement Statement (HUD-1 / ALTA) — sale proceeds to Sponsor
- K-1 (IRS Schedule K-1) — tax document issued to each LP reflecting their share of gain/loss
- Final capital account statements (per LP)
- Sale closing docs (mirror of acquisition closing, reversed)
- LP distribution notices and wire confirmations

**Health signal:** Sale contract date vs. target exit date; days from contract to LP distribution funding.

**Design note:** Exit mirrors Stages 1–4 from the seller's perspective. The deal page should surface a "Selling" mode when the Sponsor marks the asset for exit — this switches the stage view to seller-side artifacts while preserving the acquisition history.

---

## Cross-stage observations

### Compressed timelines
Aggressive deals can compress LOI + DD into 30–45 days total. Risk: less time for DD discovery means more closing-stage surprises.

### Parallel workstreams in DD
DD is the only stage where multiple personas are simultaneously active and dependent on each other:
- Sponsor's DD findings affect attorney's PSA drafting.
- Lender's underwriting depends on Sponsor's findings.
- Title commitment must align with what attorney drafts.

This is why DD is the highest-friction stage AND the biggest opportunity for the product to add value (the document vault, the shared status, the multi-persona views).

### Killer issues by stage
| Stage | Common deal-killers |
|---|---|
| Sourcing | Price/cap rate misalignment; seller not actually motivated |
| LOI | Disagreement on contingencies, timing, EMD |
| DD | Environmental Phase II findings; financing falls through; title issue (encroachment, lien) |
| Closing | Last-minute lender condition; wire issue; recording delay |
| Asset-mgmt | Tenant default; covenant breach; capex blowout |
| Exit | Buyer financing falls through; appraisal gap; LP disagreement on timing |

### Underwriting throughout the lifecycle

The SDA (Syndicated Deal Analyzer) is underwritten CONTINUOUSLY from Sourcing through Asset Management — it is not a discrete stage. Archive evidence shows 30+ SDA versions per deal, with the model evolving through LOI refinement, DD findings, closing true-ups, and annual budget cycles. Underwriting is not a UI stage; it is a continuous Sponsor activity.

**Design implication:** Do not create an "Underwriting" stage in the deal page. Instead, surface the SDA and financial model tracking under a tab or collapsible within each stage (Sourcing, LOI, DD, Closing, Asset Mgmt). This prevents confusion with the discrete six-stage lifecycle and matches Sponsor mental models.

---

## Parallel workstreams (surfaces)

Two workstreams run ALONGSIDE the sequential stages. They are not stages — they have their own timelines and personas — but they are tightly coupled to the deal.

### Surface 1: Capital Raise

**Timeline:** Typically active during LOI + DD + Closing (sometimes pre-LOI if the Sponsor pitches the opportunity to LPs before terms are set).

**Personas:**
- **Sponsor** — Primary. Structuring and running the offering; managing LP relationships; executing the subscription close.
- **LP Investor** — Primary. Reviewing the opportunity; committing capital; signing subscription docs.
- Broker, Lender, Attorney, Title — N/A. These personas do not participate in LP interactions; they are invisible to the Capital Raise surface.

**Artifacts:**
- Offering Memorandum (OM — LP-facing marketing doc; distinct from the property OM from the broker)
- Subscription agreement (LP signs to commit capital)
- LP commitment ledger (Sponsor tracks committed vs. target equity)
- Capital call notices (when Sponsor draws committed capital)
- K-1s (issued post-close for each LP's tax year)

**Key decisions surfaced:**
- 506(b) vs. 506(c) offering structure (no general solicitation vs. verified accredited only)
- Minimum and maximum LP check sizes
- Preferred return terms (typically 6–8%)
- Promote / carried interest split
- Management fees (asset management fee, acquisition fee)

**Health signals:** Capital raised vs. target equity; number of committed LPs; days to first capital call.

### Surface 2: Investor Portal

**Timeline:** Persistent from LP commitment through Exit. Active throughout Asset Management and beyond — LPs remain in the portal after exit until final K-1s and distributions are settled.

**Personas:**
- **LP Investor** — Primary. Read-only access to their investment, distributions, documents, and tax forms.
- **Sponsor** — Admin. Posts updates, issues capital calls, processes and records distributions, uploads tax documents.
- Broker, Lender, Attorney, Title — N/A. These personas have no access to or visibility into the LP portal.

**Artifacts visible to LPs:**
- LP commitment amount and capital call history
- Capital call notices (upcoming and past)
- Distribution history (amounts, dates, wires)
- Quarterly and annual performance reports
- Tax documents (K-1 — downloadable PDF)

**Key decisions:**
- Public vs. private portal access (web-based vs. email/document delivery)
- Distribution frequency (monthly vs. quarterly)
- Tax document delivery method (PDF download vs. integrated tax platform)
- LP update cadence (quarterly letter vs. ad hoc deal updates)

**Health signals:** LP engagement (log-in frequency, document views); distribution velocity (days from sale close to LP funding wire).

---

## How this connects to the product

The six-stage lifecycle, Capital Raise surface, and Investor Portal surface represent three distinct navigation targets in the product:

1. **Stage view** — The deal page with a six-stage indicator and stage-grouped views (documents, parties, tasks). All five personas use this surface; each sees a persona-filtered view of the same stage data. Underwriting (SDA) surfaces as a tab within each stage, not as a stage itself.

2. **Capital Raise tab** — A separate top-level tab on the deal page (or a standalone section in the Sponsor's dashboard). Only Sponsor and LP Investor personas access this surface. Broker, Lender, Attorney, and Title do not see Capital Raise data by default.

3. **Investor Portal tab** — A read-only LP dashboard, accessible post-commitment. Sponsor has admin rights; LPs have read-only rights. This is a distinct product surface from the deal page — it answers "how is my investment performing?" not "what is happening in this deal?"

The pipeline view groups deals by stage (all six stages) with at-a-glance status. The document vault groups by stage per the persona-empathy lens. The "next steps" / task system uses stage as a key axis for all personas.

---

## Sources

- Industry-standard CRE deal lifecycle (ICSC, NAIOP standards).
- Practitioner experience from product user research (customer calls under `product/customers/`).
- Phase 1a archive mining findings (2026-05-24 vertical-slice prototype plan, `plans/2026-05-24-vertical-slice-prototype.html`).
- SDA v2.8 anatomy analysis (Phase 1b findings) — continuous underwriting evidence from 30+ model versions per deal.
