# Vertical-Slice Prototype — Master PRD

---

**Related plan:** [`plans/2026-05-24-vertical-slice-prototype.html`](../../plans/2026-05-24-vertical-slice-prototype.html)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../strategy/canonical-deal.md)
**Personas:** [`docs/domain/personas.md`](../../docs/domain/personas.md)
**Deal lifecycle:** [`docs/domain/deal-lifecycle.md`](../../docs/domain/deal-lifecycle.md)
**Glossary:** [`docs/domain/glossary.md`](../../docs/domain/glossary.md)
**SDA anatomy:** [`product/strategy/sda-v28-anatomy.md`](../strategy/sda-v28-anatomy.md)
**Feature index:** [`feature-index.yaml`](../../feature-index.yaml)
**Magic moment:** [`product/strategy/magic-moment.md`](../strategy/magic-moment.md)
**Stage briefs:** [`product/PRDs/sourcing/brief.md`](sourcing/brief.md) | [`underwriting/brief.md`](underwriting/brief.md) | [`loi/brief.md`](loi/brief.md) | [`dd/brief.md`](dd/brief.md) | [`closing/brief.md`](closing/brief.md) | [`asset-management/brief.md`](asset-management/brief.md) | [`exit/brief.md`](exit/brief.md) | [`capital-raise/brief.md`](capital-raise/brief.md) | [`investor-portal/brief.md`](investor-portal/brief.md)

---

## 1. Overview

The Vertical-Slice Prototype is a multi-persona real estate deal hub that walks a single deal — Bridgewater Flats, a 60-unit value-add multifamily acquisition in Oklahoma City — from initial property sourcing through exit and final LP distributions. It is not a feature demo; it is a fully navigable product prototype covering all six personas (Sponsor/GP, LP Investor, Broker, Lender, Attorney, Title) with role-gated views, AI agents at key workflow inflection points, and two parallel surfaces (Capital Raise, Investor Portal) that run alongside the six sequential deal stages. All data is MSW-mocked; no backend, no real auth, no real third-party integrations.

The thesis: syndicators today stitch together Dropbox, Monday.com, SyndicationPro, Excel, Jotform, DocuSign, and Yardi to run a deal. Every tool switch is a context switch; every context switch is a risk of version chaos, missed status, or dropped LP communication. This prototype demonstrates that one AI-native hub can consolidate front-of-funnel workflows — sourcing, underwriting, due diligence, capital raise, LP relations — while leaving back-of-house operations (Yardi, AppFolio) as integrated data consumers rather than replaced systems.

---

## 2. Personas

Six personas orbit every deal. The Sponsor/GP is the primary product user; all other personas operate within the product surface the Sponsor controls.

| Persona | JTBD | Prototype role |
|---|---|---|
| **Sponsor / GP** | Source, underwrite, raise capital, close, manage, and exit deals without context-switching across five disconnected tools | Primary. The axis around which all features are designed. Drives every stage, all AI agent interactions, and the Capital Raise surface. |
| **LP Investor** | Review deal terms before committing, track invested capital, access distributions and K-1s | Primary (Investor Portal surface). Passive on deal-room operations; active on their own investment ledger. Sees only what Sponsor has explicitly shared. |
| **Broker** | Get deals to closing as fast as possible; share docs and status without leaving the deal context | Secondary. Receives deal access from Sponsor. Read-only on underwriting and capital raise. Active on Sourcing, LOI, and document sharing. |
| **Lender** | Confirm deal meets loan terms; monitor covenants without chasing brokers | Secondary. Read-only deal page filtered to lender package (term sheet, financials, covenant status). No access to LP commitments or Sponsor-internal underwriting. |
| **Attorney** | Confirm every doc is the final signed version; track the closing checklist; catch legal issues before they delay closing | Secondary. Deal page — Closing tab. Document vault with "signed version" badge. No access to LP data or capital raise. |
| **Title** | Confirm title is clear; coordinate signing and funding; get deed recorded without errors | Secondary. Closing tab — title package subset. No access to anything outside their closing items. |

Sub-personas documented in [`docs/domain/personas.md`](../../docs/domain/personas.md). For the prototype, we design for the "solo syndicator / emerging sponsor" sub-persona — most acute pain, widest coverage of tool sprawl, fastest path to validation.

---

## 3. Scope

### In scope

**Sponsor-primary deal stages (sequential):**
- Sourcing — deal intake from three broker input types (polished OM, abbreviated flyer, raw dump); initial quick-look underwriting; deal entry into pipeline
- LOI — offer drafting and negotiation; signed LOI tracking; EMD and escrow status
- Due Diligence (DD) — multi-party coordination; document vault with AI summarization; DD checklist; lender underwriting parallel track
- Closing — closing checklist; attorney + title + lender coordination; signed closing docs
- Asset Management — ongoing NOI tracking; lender covenant compliance; LP performance reporting trigger
- Exit — sale decision mode; listing artifacts; deal room mirroring from seller's perspective

**Parallel surfaces:**
- Capital Raise — LP commitment ledger; soft-circle vs. hard-commit tracking; offering terms; subscription status; capital call schedule
- Investor Portal — LP-facing dashboard: offering review, distribution history, capital call tracking, K-1 access

**Underwriting (continuous tab, not a stage):**
- SDA model version history — each version timestamped, with delta notes
- Key return metrics display — IRR, equity multiple, cash-on-cash, DSCR
- Sensitivity scenario toggling (Base / Bull / Bear cases)
- Input normalization from all three broker input types

**Persona surfaces and role-gating:**
- Role-based tab visibility on the deal page (Sponsor sees all; LP sees Offering tab only; Lender sees lender package; Attorney and Title see closing tab only)
- "View as" role-switcher for Sponsor to preview how other personas see the deal page
- Six-persona visibility matrix enforced on all data access

**AI agent catalog (P8c to be detailed in P9 deep PRDs, stub here):**
- Underwriter Agent — OM → SDA normalization
- DD Agent — inspection + environmental + lender financials → DD summary + risk scoring
- Capital Raise Agent — LP roster + check sizes → offering summary + commitment tracker
- LP Relations Agent — deal performance → LP report for Investor Portal

**Canonical deal fixture data:**
- Bridgewater Flats (all fixture data per [`product/strategy/canonical-deal.md`](../strategy/canonical-deal.md))
- Five LPs with named entities, check sizes, and commitment status
- Named parties: Ryan Castellano (Broker), Sarah Okafor (Lender), David Nkemdirim (Attorney), Patricia Weston (Title)

### Out of scope

- Backend auth — no real authentication or session management (MSW-mocked user context)
- Real data persistence — no database; all state is client-side or MSW-intercepted
- Real third-party integrations — Yardi, AppFolio, DocuSign, KYC/AML providers; API shapes specced, not wired
- Multi-tenancy — single Sponsor (Marcus Delgado / Westbridge Capital Partners) in the prototype
- Real LP users — LP Investor views are mocked from Sponsor's perspective (role-switch, not real LP session)
- Pricing or monetization modeling
- Mobile-first design — desktop-first; responsive behavior deferred to post-prototype
- Property-level operations — tenant management, maintenance tickets, rent collection (Yardi/AppFolio domain, not ours)
- LIHTC / affordable housing workflows
- Fund structure (portfolio-level) — one deal at a time; no fund admin waterfall
- Real 506(b) compliance tooling — we show the subscription flow UI shape but do not connect to VerifyInvestor or Parallel Markets
- Multiple simultaneous deals — pipeline shows one active deal (Bridgewater Flats); additional pipeline entries are static placeholders
- Live syndicator validation — deferred to post-build (see §11)

---

## 4. Core problem we're solving

Syndicators today stitch together five to seven disconnected tools to run a single deal. The average emerging sponsor uses Dropbox or Google Drive for documents, a spreadsheet for LP tracking, SyndicationPro or a competitor for the investor portal, email threads for lender and attorney coordination, and the SDA (Syndicated Deal Analyzer) in a locally-saved Excel file for underwriting. Every handoff between tools is an opportunity for version drift, missed status, and context loss.

The five frictions this prototype directly addresses:

1. **Data re-entry:** Broker OM arrives as a PDF; Sponsor manually re-keys 40+ fields into the SDA. Solved by the Underwriter Agent, which parses the OM and normalizes inputs into the SDA's expected shape.
2. **Document version chaos:** Multiple LOI drafts emailed around; the wrong version goes to title. Solved by the document vault with signed-version badges and a canonical "live" version indicator.
3. **Async coordination tax:** Sponsor spends 30–45 minutes per week chasing lender, attorney, and broker for status they should be able to self-serve. Solved by the multi-persona deal room with role-gated read-only access.
4. **Capital raise opacity:** "How much have we raised?" answered by opening a spreadsheet, counting soft-circles from memory, and doing math. Solved by the Capital Raise tab with live LP commitment tracker.
5. **LP visibility gap:** LPs receive a PDF pitch deck and quarterly email updates; they have no persistent view of their investment. Solved by the Investor Portal — a persistent LP dashboard with distribution history, capital call status, and documents.

The product is positioned as the front-of-funnel hub — the deal-origination-to-close layer — not as a replacement for back-of-house property management. Yardi and AppFolio handle tenant operations; this product handles deal operations. Integration hooks for Yardi are specced as API shapes but not wired in the prototype.

---

## 5. Success criteria

Each criterion is measurable against the Bridgewater Flats fixture data in a clickable prototype walkthrough with a target syndicator.

- [ ] **End-to-end deal walk:** A Sponsor persona can navigate Bridgewater Flats from Sourcing through Exit without hitting a dead end or broken state — all six stages plus Capital Raise and Investor Portal accessible.
- [ ] **Underwriter Agent demo:** Starting from Sample 1 (polished OM) input, the Underwriter Agent populates the SDA's key fields (price, units, NOI, cap rate, LTV, target return metrics) without manual Sponsor entry. Measurable: zero blank required fields after agent run on Sample 1.
- [ ] **Document vault prevents version chaos:** Signed LOI is identifiable in under 30 seconds from any persona view (Sponsor, Broker, Attorney). Measurable: user finds signed LOI in under 30 seconds in usability test.
- [ ] **Capital Raise surface shows live commitment progress:** Five LPs with named check sizes and statuses (committed / soft / not-yet-contacted) visible; total raised vs. $2.5M target shown as a percentage. Measurable: all five Bridgewater Flats LPs renderable in Capital Raise tab.
- [ ] **Multi-persona role-switching works:** Sponsor can click "View as Lender," "View as Attorney," "View as LP" and see different data subsets on the same deal page. Measurable: three role views render without console errors.
- [ ] **LP Investor Portal accessible:** A simulated LP Investor view shows Ridgemont Capital LLC's commitment ($150K), capital call status, and distribution history (mock data). Measurable: Investor Portal renders with LP-level data for at least one named LP.
- [ ] **Validation interview scheduled:** Eric Nelson or Shane Brooks (Wild Oak Capital, identified as first external validator) has seen DD stage (P10 Stage 1) and provided written feedback before declaring prototype "done."

---

## 6. Primary persona: Sponsor / GP

The Sponsor is the product's axis. Every workflow in this prototype is either designed for the Sponsor directly or designed to reduce the coordination load the Sponsor currently carries manually.

### JTBD

"I want to source properties, underwrite them continuously, raise capital from LPs, manage deals through closing, and monitor performance — all while collaborating with lenders, attorneys, and brokers without losing context."

### What they look at first

1. Pipeline — how many deals are live; what stage; aggregate capital raise progress.
2. Current deal's capital stack — equity targeted vs. committed; LP count; soft-circled vs. hard-committed.
3. SDA status — which version is active; when last updated.
4. Active LOIs — submitted; accepted; expiration dates.
5. Closing timeline — funding date; title clear date; attorney checklist status.

### Friction patterns we address

| Friction | How the prototype addresses it |
|---|---|
| SDA version chaos — multiple Excel files emailed around | SDA version history tab: each version timestamped, delta-noted, "active" version badged |
| Lender/attorney/broker status chasing | Role-gated deal page: each party self-serves their view; status changes are visible to Sponsor without a call |
| LP commitment tracking via spreadsheet | Capital Raise tab: live commitment ledger with soft-circle / hard-commit status per LP |
| Manual OM → SDA re-entry | Underwriter Agent: parses OM (all three input types) and pre-populates SDA fields |
| Co-GP equity split not captured | Capital structure tab: GP/LP waterfall, co-GP split (Westbridge 70% / Ironbridge 30%), promote logic |

### Mental model quirks (design-forcing constraints)

- "Underwriting" is continuous, not a stage. Do not create an "Underwriting" stage — surface it as a tab available at every stage.
- "Capital raised" and "capital targeted" must be simultaneously visible at all times.
- "Sponsor equity" (GP check) and "LP equity" appear as separate line items in Sources and Uses — never conflated.
- Deals are tracked by property name and sponsorship entity, not a deal ID.
- "Soft circle" (verbal LP commitment) and "hard commit" (signed subscription + capital call issued) are distinct statuses with distinct visual treatments.
- "The deal" has multiple parallel tracks — capital, legal, lender — that all close simultaneously. The product must make it clear which track is blocking.

### Where they spend time (navigation priorities)

1. Pipeline (home screen default)
2. Deal page — all stages, rotating focus
3. Capital Raise tab — daily when actively fundraising
4. Underwriting tab — continuous; accessed whenever market data or property info changes
5. Closing tab — dominant in the 30 days before close

---

## 7. Canonical deal

All PRDs, mockups, RFCs, and mock data reference **Bridgewater Flats** exclusively. The canonical-deal file is the authoritative source for every number, name, and narrative detail.

**Quick reference:**

| Field | Value |
|---|---|
| Deal name | Bridgewater Flats |
| Address | 4820 Bridgewater Crossing Blvd, Oklahoma City, OK 73179 |
| Units | 60 (garden-style multifamily, built 1994) |
| Acquisition price | $10,000,000 ($166,667/unit) |
| Entry cap rate | 5.00% as-is |
| Senior debt | $6,500,000 (65% LTV, 4.75% fixed, Berkadia) |
| Preferred equity | $1,000,000 (6% pref, Ironbridge Preferred LLC) |
| LP common equity raise | $2,500,000 (506(b), 5 LPs) |
| Stabilized DSCR | 1.38x |
| Target exit | Q4 2030, $13,500,000 at 4.50% cap rate |
| Sponsor / Lead GP | Marcus Delgado / Westbridge Capital Partners LLC |
| Co-Sponsor | Jennifer Holt / Ironbridge Realty Group LLC |
| Broker | Ryan Castellano, Marcus & Millichap OKC |
| Lender contact | Sarah Okafor, Berkadia Commercial Mortgage |
| Attorney | David Nkemdirim, Crowe & Dunlevy P.C. |
| Title | Patricia Weston, First American Title — OKC |

Full deal detail, LP roster, broker input samples, and number sanity reference: [`product/strategy/canonical-deal.md`](../strategy/canonical-deal.md).

Do not invent alternative deal names, figures, or parties in any PRD, mockup, or fixture file. All corrections go into the canonical-deal file first, then propagate.

---

## 8. Data model sketch

High-level entities and their relationships. Detailed RFC is the P5 deliverable; this section establishes vocabulary and shapes the RFC brief.

| Entity | Key fields | Key relationships |
|---|---|---|
| **Deal** | id, propertyName, address, stage, acquisitionPrice, capitalStructure, timeline | Has many Parties, Documents, Tasks, SDA Versions, Capital Commitments |
| **Party** | id, dealId, personaType (Sponsor/LP/Broker/Lender/Attorney/Title), name, firm, accessLevel | Belongs to Deal; accessLevel drives role-gating |
| **Document** | id, dealId, stage, category, filename, uploadedAt, signedVersion (bool), signedAt, uploadedBy | Belongs to Deal; filtered by stage and personaType in views |
| **Task** | id, dealId, stage, description, assignedTo, dueDate, status, personaType | Belongs to Deal; visible based on persona (attorney sees their checklist items; title sees title items) |
| **SDA Model Version** | id, dealId, versionNumber, createdAt, createdBy, status (active/draft/archived), keyInputs, keyOutputs, deltaNote | Belongs to Deal; versioned append-only |
| **Capital Commitment** | id, dealId, lpPartyId, targetAmount, committedAmount, status (soft/hard/funded), capitalCallHistory | Belongs to Deal; Sponsor + LP Investor access only |
| **AI Agent Action** | id, dealId, agentType, runAt, inputSummary, outputSummary, status (pending/complete/review-required), approvedBy | Belongs to Deal; user approval gates every agent output |
| **Distribution** | id, dealId, lpPartyId, amount, distributionDate, type (operating/sale), status | Belongs to Deal; LP Investor + Sponsor access only |

**Sponsor/LP surface split:** One product, deep role-gating. The deal page is a single React route. The `Party.accessLevel` and `Party.personaType` fields drive which tabs and data sections render. Detailed in [`docs/domain/personas.md`](../../docs/domain/personas.md) — "Sponsor/LP surface architecture decision."

RFC (P5) must model: stage transitions, document visibility predicates, SDA version append-only constraint, and the Capital Commitment state machine (soft → hard → funded).

---

## 9. Input normalization as first-class feature

Real broker inputs vary wildly. The product must ingest three distinct input types and normalize them into the SDA's expected shape without requiring manual Sponsor re-entry for the common case.

| Input type | Description | Product behavior |
|---|---|---|
| **Sample 1 — Polished OM** (Marcus & Millichap standard) | 2-page PDF with financial tables, rent roll, T-12 attachment | Ideal extraction. OCR + structured extraction populates SDA fields automatically. Underwriter Agent runs without data-gap prompts. |
| **Sample 2 — Abbreviated flyer** (email blast format) | 1-page PDF or inline email; headline numbers only; no T-12, no rent roll | Partial extraction. Agent surfaces "data gaps" prompt: missing T-12, rent roll, pro forma. Sponsor manually requests full OM or enters manually. |
| **Sample 3 — Raw dump** (unstructured, multi-file) | iPhone photo, scanned Excel-as-PDF, forwarded email with tab-separated rent roll, voice memo transcript, competitor comp sheet | Stress test. Agent: (a) accepts all file types; (b) surfaces confidence score and data completeness; (c) prompts Sponsor to tag fields manually; (d) flags contradictions (property name mismatch, price range discrepancy). Human review required before SDA commit. |

The Underwriter Agent (see §10) owns this normalization layer. Its first gating decision: "has this broker OM been parsed and approved?" Yes → proceed to SDA. No → surface flagged fields for Sponsor review before any SDA version is created.

All three input samples for Bridgewater Flats are documented in [`product/strategy/canonical-deal.md`](../strategy/canonical-deal.md) — Input Samples section. PRDs for document ingestion, agent flows, and deal intake must test against all three.

---

## 10. AI agent catalog (stub — detail in P9 deep PRDs)

Each agent has a defined input, output, and a hard boundary: the user approves before any agent output is committed to the deal record. No agent auto-commits.

| Agent | Input | Output | Decision boundary | Stage active |
|---|---|---|---|---|
| **Underwriter Agent** | Broker OM (any of 3 formats) | SDA model with normalized inputs + extracted assumptions flagged for review | Sponsor reviews field-by-field before committing to SDA version | Sourcing → onward |
| **DD Agent** | Inspection reports + environmental reports + lender financial review | DD summary + risk scoring by category (physical, environmental, financial, legal, title) | Sponsor reviews before marking DD items "complete" | DD stage |
| **Capital Raise Agent** | Sponsor's LP roster + target check sizes | Offering summary + live commitment tracker seeded with LP names and targets | Sponsor manages commitment approvals manually; agent does not contact LPs | LOI → Closing (Capital Raise surface) |
| **LP Relations Agent** | Deal performance data (monthly/quarterly NOI actuals vs. pro forma) | Draft LP update report for Investor Portal | Sponsor publishes; agent does not post directly | Asset Management → Exit |
| **Closing Prep Agent** | Closing checklist items + document vault status | Outstanding items summary + "blocking" flag for each missing item | Sponsor and Attorney review; agent does not modify checklist | Closing stage |

Agent design principles:
- Agents surface information; humans make decisions.
- Every agent run is logged as an `AI Agent Action` record (see §8).
- Agent confidence scores are shown; Sponsor can override any extracted or inferred value.
- Agent I/O boundary: agent reads the vault and structured deal data; it does not write to deal records without explicit Sponsor approval.

Full agent specifications (I/O schemas, prompt design, confidence scoring) are P9 deliverables, one deep PRD per agent.

---

## 11. Deferred-validation risk

This prototype was scoped against:
- Sponsor Donovan's first-person mental model as an active syndicator.
- Archive evidence from deal files (SDA version history, email threads, LP documents) mined in Phase 1a.
- Domain synthesis from published practitioner resources (Michael Blank, Tactica RES, SyndicationPro docs).

What was NOT done: live external syndicator interviews. The standard product development protocol calls for at least three customer discovery interviews before PRD lock. Phase 8.5 (external discovery interviews) was deliberately skipped to accelerate to prototype.

**Identified risk:** The product may have missed material workflows, naming conventions, or mental model mismatches that only surface from a second syndicator's perspective.

**Named validator:** Eric Nelson and/or Shane Brooks of Wild Oak Capital (names appear as recurring JV partners in the archive; identified as the most accessible external reference). Scheduled walkthrough: when P10 Stage 1 (DD stage, the highest-friction surface) is clickable in the browser.

**Mitigation actions:**
1. This risk is documented in the master PRD and flagged for the Reviewer before any engineering work begins.
2. The prototype is instrumented to support usability testing (task timing, error logging) so the first external session produces quantitative as well as qualitative data.
3. Stage briefs (§ below; separate files) each include a "validation questions for syndicators" section to structure the first external interview.

---

## 12. Success metrics

These metrics are measurable after P10 build. Baseline values are from practitioner estimation; treatment values are prototype targets.

| Metric | Baseline (current state) | Target (prototype) | How measured |
|---|---|---|---|
| OM → SDA-ready underwriting model | ~20 minutes of manual Sponsor data entry | Under 5 minutes with Underwriter Agent on Sample 1 (polished OM) | Timed task in usability session: "Start from this OM PDF, get to a submitted SDA" |
| Time to find signed LOI | ~8 minutes of email search across 3 tools | Under 30 seconds in document vault | Timed task: "Show me the signed LOI for Bridgewater Flats" |
| LP commitment status visibility | Requires opening a separate spreadsheet and cross-referencing email | Real-time in Capital Raise tab; under 10 seconds to answer "how much have we raised?" | Timed task in syndicator session |
| LP knows their investment status | Email or PDF update; LP cannot self-serve | LP logs into Investor Portal; sees balance, capital call status, and last distribution in under 30 seconds | Timed LP-role usability task |
| Stage progression (DD to closing) | 45 days average in practitioner literature | Observational/neutral — we are not claiming to reduce cycle time in prototype | Post-launch metric; not a prototype success criterion |
| External validator engagement | 0 (no live interviews completed) | 1 scheduled walkthrough by P10 Stage 1 completion | Binary: session scheduled + completed |

---

## 13. Risks and assumptions

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Stage model mismatch — our 6-stage + 2-surface model doesn't match how a real syndicator thinks | Medium | High | Named validator walkthrough (§11); stage model revised in P1a from 7 to 6 stages based on archive evidence |
| Input variability underestimated — Sample 3 (raw dump) produces so many edge cases that normalization is impractical in prototype | High | Medium | Prototype shows the UI shape (confidence score, field-tagging, conflict flags) without needing a production-quality parser; MSW mocks the normalization output |
| Persona visibility matrix too complex to implement cleanly | Medium | High | RFC (P5) locks role-gating predicates before code; role-switch "View as" feature is the most important correctness test |
| AI agent scope creep — agents try to do too much | Medium | Medium | Hard boundary: agents never auto-commit; each agent is scoped to one output type; P9 deep PRDs constrain scope per agent |
| "One product" architecture rejected by external validators | Low | High | Architecture decision documented and reasoned in personas.md; surfaced explicitly to validator in walkthrough |
| Juniper Square / Agora workflow incompatibility — validators turn out to be Juniper Square users whose mental model doesn't transfer | Low | Medium | Archive confirms no Juniper Square usage; Agora absent from archive; validates our positioning against the mid-market non-institutional segment |
| Deferred validation catches a structural misalignment post-build | High | High | Document risk explicitly (this section); schedule validator before P10 is complete, not after |

---

## 14. Dependencies and sequencing

```
P4 (this PRD + stage briefs + magic moment)
    ├─ P5: RFC — state shape, data model, role-gating predicates [MUST precede code]
    ├─ P6: Design system — tokens, component library, persona accent colors [MUST precede P7]
    │       └─ P7: Mockups — DD stage first (magic moment), then full stage set [MUST precede P8a eng plan]
    │               └─ P8a: Engineering plan — depends on P7 mockup, P5 RFC
    └─ P8b: Competitor analysis [background; informs positioning, not blocking]
    └─ P8c: AI agent catalog + deep specs [feeds P9 deep PRDs]
P9: Deep PRDs (JIT, per P10 build order — DD first, then remaining stages)
P10: Build (P10 Stage 1 = DD stage; then remaining stages in priority order)
```

**Why this sequence:**
- P5 RFC must lock state shape before a single React component is written. State is the riskiest lever — wrong entities mean a rewrite, not a refactor.
- P6 design system must inform P7 mockups so tokens are consistent before components are built.
- P7 mockup validates design system before P8 parallelizes — one mockup (DD stage) is enough to unblock P8a.
- P8 agents work in parallel because they depend on P7 (eng plan), not on each other.
- P9 deep PRDs are just-in-time: written per stage immediately before that stage enters P10 build.
- P10 build order: DD stage first (highest value, highest friction, the magic moment surface) → then Closing → Capital Raise → Sourcing/LOI → Asset Management → Exit → Investor Portal.

---

## 15. Not in scope (explicit list)

This section exists as a forcing function. If a request for any of the following appears during P10, it requires a scope-change decision — not an ad hoc build.

- Real authentication, session management, or multi-tenancy
- Real database or data persistence beyond client-state + MSW
- Real Yardi, AppFolio, DocuSign, or any third-party API integration
- KYC/AML provider integration (VerifyInvestor, Parallel Markets) — UI shape shown, not wired
- Pricing, monetization, billing, or subscription management
- Mobile-first or native mobile design
- Property-level operations — tenant management, maintenance, rent collection, lease management
- LIHTC / affordable housing regulatory workflows
- Fund-level structure — no portfolio-level NAV, no fund admin waterfall
- Multiple simultaneous deal-room entries with real data (pipeline is seeded with static placeholders beyond Bridgewater Flats)
- Real LP user sessions — LP views are Sponsor role-switches, not real LP auth
- Live syndicator validation (pre-build) — deferred to post-P10 Stage 1
- Automated lender covenant alerting beyond a static display
- E-signature integration — subscription agreement signing is a UI flow only; no DocuSign/HelloSign wired

---

## Open questions

| Question | Owner | Needed by |
|---|---|---|
| Should the Underwriting tab appear on EVERY stage tab, or only on Sourcing, LOI, and DD? (Asset Management and Exit have different underwriting needs — refinance model vs. original SDA) | PM + Architect | Before P7 mockup |
| Does the "View as" role-switcher show the Sponsor a real-time filtered view, or a snapshot? Snapshot is safer for prototype; real-time raises questions about state synchronization | Architect | P5 RFC |
| Which LP should the LP Investor Portal demo feature — Ridgemont Capital (smallest, most hand-holding needed) or Sunrise Capital Partners (largest, most sophisticated)? Demo persona affects which edge cases we design for | PM | Before P7 Investor Portal mockup |
| Does the exit stage live on the SAME deal record as the acquisition, or does it create a new deal record? "Selling mode" (per deal-lifecycle.md) suggests the same record with a status flip — confirm with validator | PM + Architect | P5 RFC |
| What is the first external validator session format — moderated usability test or free walkthrough? This affects instrumentation requirements in P10 | PM | Before P10 Stage 1 completion |
| Does the Broker have their own pipeline view (showing all deals they're engaged on across multiple Sponsors), or do they only see individual deals they've been invited to by a Sponsor? The distinction affects the Broker navigation model and whether Broker has any home screen at all | PM + Architect | P5 RFC — this is an architectural question, not a UI question |

---

## Risks

| Risk | Severity | Mitigation |
|---|---|---|
| No live syndicator interviews before build | High | Named validator (Eric Nelson / Shane Brooks); walkthrough scheduled for P10 Stage 1 | 
| Input normalization scope underestimated for Sample 3 | Medium | MSW-mock the normalization output; prototype shows UI affordances, not production parser |
| Role-gating predicates become a cross-cutting concern that blocks every component | High | P5 RFC defines role-gating as a first-class data layer (not a UI layer); components read from a single access-control object |
| Magic moment screen (DD vault) is too dense for a first impression | Medium | Magic moment PRD (separate file) includes a "first 5 seconds" framing spec for the designer |
| Co-GP equity split (Westbridge 70% / Ironbridge 30%) is not a workflow other syndicators recognize | Low | Prototype treats co-GP split as a capital structure field, not a feature; validator can confirm whether to promote it |

---

## Cross-persona implications

| Persona | Role | Implication |
|---|---|---|
| Sponsor / GP | Primary | This PRD is written for the Sponsor. Every section is Sponsor-first. |
| LP Investor | Primary (Investor Portal surface) | Gets a persistent, role-gated dashboard. Cannot see Sponsor-internal underwriting, other LPs' commitment sizes, or co-GP equity terms. Portal navigation defaults to their portfolio, not the pipeline. |
| Broker | Secondary | Deal page access granted by Sponsor. Reads-only on underwriting and capital raise tabs. Active on Sourcing (OM upload, initial deal entry) and LOI (doc sharing, status). Does not see LP data. |
| Lender | Secondary | Read-only deal page filtered to lender package. Covenant status visible in Asset Management stage. Does not see LP commitments, capital raise progress, or Sponsor-internal underwriting notes. |
| Attorney | Secondary | Deal page — Closing tab only (plus document vault for closing-stage docs). Sees "signed version" badge on all documents. Does not see LP data, capital raise, or underwriting tab. |
| Title | Secondary | Closing tab — title package subset only. Sees title-specific docs (commitment, survey, tax certs). Does not see LP data, capital raise, underwriting, or attorney-specific legal docs. |
