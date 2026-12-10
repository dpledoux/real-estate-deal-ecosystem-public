# Personas

The six primary personas for the real estate deal ecosystem prototype. Each entry includes Jobs-to-be-Done, what they look at first, friction patterns, and mental-model quirks.

These are the canonical reference for any feature that touches user-facing surfaces. Designers and PMs consult here for the `persona-empathy` skill.

**Last updated:** 2026-05-24

**Change from prior version:** Sponsor/GP promoted from sub-persona under "Investor" to first-class 6th persona. "Investor" renamed "LP Investor" and repositioned as passive capital provider. Visibility matrix expanded to six rows. New section added: "Sponsor/LP surface architecture decision." Sources updated to reflect Phase 1a archive mining findings (2026-05-24 vertical-slice prototype plan).

---

## Sponsor / GP

The active operator. Sources properties, structures and raises capital from LPs, manages deals through closing, and monitors asset performance. The Sponsor is the axis around which every other persona orbits — they hold the deal relationship with broker, lender, attorney, and title simultaneously.

### Job-to-be-done

> "I want to source properties, underwrite them continuously, raise capital from LPs, manage deals through closing, and monitor performance — all while collaborating with lenders, attorneys, and brokers without losing context."

### Sub-personas
- **Solo syndicator / emerging sponsor** — 1–5 deals in flight; wears every hat; most acute pain with document chaos and LP communication.
- **Established sponsor / multi-asset GP** — 10+ deals; has an acquisitions team; needs deal-level and portfolio-level views simultaneously.
- **Co-GP / co-sponsor** — Two GPs splitting deal roles; needs visibility into each other's capital raise progress and equity split.

### What they look at first
- Pipeline: how many deals are live and what is the aggregate capital raise progress.
- Current deal's capital stack: equity targeted vs. committed, LP count, soft-circled vs. hard-committed.
- SDA status: which version of the underwriting model is active and when it was last updated.
- Active LOIs and their expiration dates.
- Closing timeline: funding date, title clear date, attorney checklist status.

### Friction patterns
- Chasing lender/attorney/broker for status updates they should be able to self-serve.
- SDA version chaos: multiple versions of the underwriting model emailed around, no canonical "live" version.
- No visibility into LP commitment status between conversations — relying on a separate spreadsheet or email thread.
- Manual back-and-forth on financials: broker wants numbers, lender wants a package, LP wants a summary — all from the same model, reformatted each time.
- Co-GP equity split and promote logic not captured anywhere the deal team can see.

### Mental model quirks
- "Underwriting" is continuous, not a single stage — the model is updated from first look through closing as assumptions change.
- "Capital raised" vs. "capital targeted" are two distinct numbers; both must be visible at all times.
- "Sponsor equity" (GP check) is different from "LP equity" — they appear separately in Sources and Uses.
- Deals are tracked by property name and sponsorship entity, not by a deal ID.
- "The deal" has multiple parallel tracks (capital, legal, lender) that all need to close simultaneously; context-switching across them is the primary cognitive load.
- Distinguishes between "soft circle" (verbal LP commitment) and "hard commit" (signed subscription agreement with capital call issued).

### Where they spend time in the product
- **Pipeline** — primary home screen; deal count, stage, capital raise progress at a glance.
- **Deal page — all stages** — moves through Sourcing, Underwriting, LOI, DD, Closing, Asset Management on the same deal record.
- **Capital Raise tab** — LP commitment ledger, subscription tracking, capital call schedule; accessed daily when actively fundraising.
- **Underwriting tab** — SDA version history, financial model snapshot, key return metrics (IRR, equity multiple, cash-on-cash, DSCR).
- **Closing tab** — attorney checklist, lender funding conditions, title clear status; dominant view in the 30 days before closing.

### Persona accent color
Magenta (`#c46bd9` — placeholder; final value confirmed in Phase 6 design system build).

---

## LP Investor

The passive capital provider. Reviews deal offerings before committing, tracks invested capital post-close, and accesses distributions and tax documents. LP Investors see only the deals and data that a Sponsor has explicitly shared with them.

### Job-to-be-done

> "I want to review deal terms before committing, track my money post-close, and access distributions."

### Sub-personas
- **LP — institutional / family office** — Larger checks ($500K+); formal underwriting process; expects quarterly reports and audited financials post-close; may co-invest across multiple sponsors. Wants data export.
- **LP — accredited individual** — Smaller checks ($50K–$250K); trusts the sponsor's track record; wants a clean LP portal with returns tracking and minimal friction; low deal interaction beyond initial review.

### What they look at first
- Deal summary page: property overview, offering terms, sponsor track record.
- Offering document: PPM, subscription agreement, capital call schedule.
- Capital call timeline: when is money due, how much.
- Distributions (post-close): when is the next distribution, how much, what is the cumulative return.

### Friction patterns
- Cannot find the latest version of the offering document — sponsor sends it over email and it gets lost.
- Distribution timing uncertainty: no proactive notification, no running ledger of what has been paid.
- No visibility into deal performance between sponsor-initiated reports — last quarterly update was three months ago.
- Subscription agreement signing process scattered across DocuSign, email, and manual bank wires with no status dashboard.

### Mental model quirks
- Does not think in deal stages — thinks in "I'm in" vs. "I'm not in" and then "how is my money doing?"
- "The deal" is the sponsor's deal, not their own — they are a passenger, not a driver.
- Prefers return metrics framed as cash-on-cash and equity multiple over IRR (simpler math).
- Capital call = "write a check" — wants minimal steps between intent and wire.
- Distinguishes their own investment from the total raise only when comparing their pro rata share of distributions.

### Where they spend time in the product
- **Investor Portal** — the primary LP surface: offering review, e-sign subscription, capital call tracking, distributions ledger, tax documents (K-1).
- **Deal page (LP view, read-only)** — deal summary, offering terms, sponsor updates; cannot see Sponsor-internal underwriting, co-GP terms, or other LPs' commitment amounts.

### Persona accent color
Blue (`#5b9bd5` in the design system — carried from the prior "Investor" role, which this persona replaces).

---

## Broker

The deal originator. Manages relationships (sellers, buyers, capital sources), markets properties, and shepherds deals from sourcing through closing.

### Job-to-be-done

> "I want to source deals, get them to closing as fast as possible, and not lose them to friction in the middle."

### Sub-personas
- **Listing broker** — Sell-side, marketing the property.
- **Buyer's broker / acquisitions advisor** — Buy-side, sourcing for an investor.
- **Boutique vs. institutional** — Brokerage size affects tool stack. Mid-market is sweet spot.

### What they look at first
- "What's moving today?" — activity feed across all active deals.
- Pipeline grouped by stage (their primary work view).
- Outstanding items — "what do I need to chase?"

### Friction patterns
- "Death by Slack" — context for every deal lives in a different thread.
- Doc version chaos — wrong LOI sent to the title company is a recurring nightmare.
- Lender / investor calling for updates that the broker doesn't have time to give.

### Mental model quirks
- Documents are "docs" or "files" — hates the word "vault" (sounds locked).
- Deals are "deals" universally.
- Stages are "sourcing / under contract / closing" — they merge LOI into "under contract."

### Where they spend time in the product
- Pipeline view (dominant — this is their home).
- Deal page (when actively working a deal).
- Document vault (when sharing or uploading).
- Communications (in-app messaging).

### Cross-persona note
When a Sponsor is also sourcing a deal off-market (without a broker), Broker is N/A for that deal. When a listing broker and a buyer's broker are both on a deal, each sees only their own side unless Sponsor grants broader access.

### Persona accent color
Green (`#7cb342` in the design system).

---

## Lender

The capital provider. Underwrites loans, monitors portfolio risk, and ensures covenants are maintained.

### Job-to-be-done

> "I want to confirm the deal meets my loan terms, monitor the portfolio without chasing brokers, and catch covenant issues early."

### Sub-personas
- **Bank / institutional lender** — Formal underwriting, slow but cheap.
- **Bridge lender** — Faster, more expensive; covers value-add periods.
- **Insurance company / debt fund** — Larger deals; specific covenants.

### What they look at first
- Loan-specific docs (term sheet, appraisal, insurance, financials).
- DSCR / LTV / covenant status across portfolio.
- "Is anything trending toward default?" (asset-mgmt phase).

### Friction patterns
- Having to call/email the broker for routine status (wants read-only visibility).
- Document organization that doesn't surface "lender package" cleanly.
- No visibility into deal stage from outside the broker's CRM.

### Mental model quirks
- Calls the relevant docs "the lender package" or "the loan file."
- Doesn't think in deal stages — thinks in "underwriting → committed → funded → performing."
- Covenants are top-of-mind.

### Where they spend time in the product
- Deal page (read-only view, filtered to lender-relevant data).
- Portfolio dashboard (asset-mgmt phase, covenant tracking).

### Cross-persona note
Lender sees Sponsor-shared financial data (T-12, rent roll, pro forma) but does NOT see LP commitment ledger, capital raise progress, or Sponsor-internal underwriting notes. Sponsor controls what is in the "lender package" visible set.

### Persona accent color
Amber (`#e0a834` in the design system).

---

## Attorney

The legal facilitator. Drafts and reviews documents, manages the closing checklist, ensures legal cleanliness of the transaction.

### Job-to-be-done

> "I want to confirm every doc is the final signed version, track the closing checklist, and catch any title/legal issues before they delay closing."

### Sub-personas
- **Buyer's counsel** — Drafts PSA, reviews title.
- **Seller's counsel** — Reviews PSA, drafts deed.
- **Lender's counsel** — Drafts loan docs.
- Often the same firm covers multiple roles in smaller deals.

### What they look at first
- The closing checklist — what's done, what's outstanding.
- Document versions — "is this the signed version?"
- Title status — commitment received? exceptions resolved?

### Friction patterns
- Version confusion (which PSA is final?) — same pain as brokers.
- Closing checklist scattered across email and Word docs.
- Title issues surfacing late.

### Mental model quirks
- Calls docs by their legal names (PSA, deed, COI, HUD-1).
- "Signed version" matters more than "latest version."
- The checklist is the canonical view, not the document list.

### Where they spend time in the product
- Deal page → Closing tab.
- Document vault (closing stage).
- Closing checklist view.

### Cross-persona note
Attorney sees closing docs and the closing checklist. Does NOT see LP commitment ledger, capital raise progress, or Sponsor-internal underwriting. Attorney's checklist items are visible to Sponsor (who has full deal visibility) but not to LP Investors.

### Persona accent color
Indigo (`#7e57c2` in the design system).

---

## Title

The closing operator. Issues title commitment, coordinates escrow, manages the actual closing event and recording.

### Job-to-be-done

> "I want to confirm title is clear, coordinate signing and funding, and get the deed recorded — fast and without errors."

### Sub-personas
- **Title officer** — Issues title commitment, identifies exceptions.
- **Closing agent / escrow officer** — Coordinates the closing event and disbursements.
- **Title insurance underwriter** — Approves title issues for coverage.

### What they look at first
- Title-specific docs: commitment, survey, tax certs, lien releases.
- Closing date / timing.
- Disbursement instructions.

### Friction patterns
- Receiving incomplete or outdated docs from broker.
- No visibility into pre-DD activity (their world starts late).
- Disbursement instructions changing at the last minute.

### Mental model quirks
- Calls docs by title-specific names ("commitment," "survey," "tax cert").
- Doesn't think in deal stages — thinks in "title work → clear → ready to close → recorded."
- Their world: closing-stage and post-closing only.

### Where they spend time in the product
- Deal page → Closing tab (their specific subset).
- "Title package" filtered view.
- Closing checklist (their items).

### Cross-persona note
Title sees only closing-stage data and their specific doc subset. Does NOT see LP commitment ledger, capital raise progress, Sponsor-internal underwriting, or LP Investor data. Title's closing queue is visible to Sponsor and Attorney but not to LP Investors.

### Persona accent color
Teal (`#26a69a` in the design system).

---

## Cross-persona considerations

### Who sees what (default visibility matrix)

| Persona | Sees their deals | Sees others' | Unique visibility |
|---|---|---|---|
| Sponsor / GP | All deals they originate or co-sponsor | Only portfolio / co-sponsor deals | LP commitments, capital raise progress, sponsor-internal underwriting (SDA version history, GP/LP waterfall, co-GP equity split) |
| LP Investor | Only if shared as LP by Sponsor | Limited (their own portfolio across sponsors) | Capital raise progress for committed deals; their own capital call schedule and distribution history |
| Broker | Their listings and buyer-side deals | Within their firm | Deal pipeline across their listings; broker-side activity feed |
| Lender | Their loans (deals they are funding) | No | Loan-specific docs + covenant status; lender package filtered view |
| Attorney | Deals they are engaged on | No | Legal docs + closing checklist; "signed version" badge |
| Title | Deals in closing / post-close | No | Title-specific docs + closing items; title package filtered view |

### Persona priority for prototype features

For each new feature, the PRD MUST address who is **Primary** (the feature is FOR them), **Secondary** (feature affects them but isn't designed for them), **Hidden** (data changes for them but UI doesn't), **N/A** (truly unaffected).

With six personas, the priority table must have six rows — no silent omissions.

### Common cross-persona conflicts

| Conflict | Where it shows up | Resolution heuristic |
|---|---|---|
| Sponsor wants full underwriting density; LP wants a clean summary | Deal page | Role-gated tabs: Sponsor sees Underwriting tab; LP sees Offering tab only |
| Sponsor wants LP commitment ledger private; LP wants transparency into total raise | Capital Raise tab | LP sees only their own commitment and aggregate "X% of target raised" — not individual LP amounts |
| Lender wants subset view; broker wants comprehensive | Document vault | Filter by "lender package" preset |
| Attorney's "signed version" mental model vs. others' "latest version" | Document detail | "Signed" badge prominently shown |
| Title's late-stage focus vs. others' full-lifecycle view | Stage filtering | Title default view = closing+ only |
| Sponsor wants density; LP wants spaciousness | Portal / deal page | Density is persona-driven by role, not a settings toggle |

---

## Sponsor / LP surface architecture decision

**Decision: one product with deep role-gating, not two separate surfaces.**

Sponsor and LP Investor inhabit the same deal page but with different data visibility and navigation targets. This decision was reached during Phase 1a archive mining (2026-05-24 vertical-slice prototype plan) and is canonical for all subsequent feature scoping.

**What this means in practice:**

- The deal page is a single URL and a single React route. Role determines which tabs and data sections render.
- **Sponsor view** of the deal page includes: Deal Summary, Underwriting tab (SDA version history, financial model, GP/LP waterfall), Capital Raise tab (LP commitment ledger, soft-circle vs. hard-commit, capital call schedule, new round controls), DD tab, Closing tab, Asset Management tab.
- **LP Investor view** of the same deal page includes: Deal Summary (read-only), Offering tab (PPM, subscription agreement, offering terms), and their own Capital Call / Distribution history. LP does NOT see the Underwriting tab, other LPs' commitment amounts, co-GP equity split, or Sponsor-internal notes.
- The **Investor Portal** is a shared surface accessible from both roles, but with different controls: Sponsor has admin controls (create new round, issue capital call, upload K-1); LP Investors have read-only access (review, e-sign, pay).
- Navigation for Sponsor defaults to Pipeline. Navigation for LP Investor defaults to Investor Portal (their portfolio view).

**What this explicitly rules out:**

- A separate LP-only subdomain or product (e.g., "InvestorPortal.app") — LPs are in the same product, role-gated.
- Full deal room access for LP Investors — they see a curated LP section of the deal page, not the full Sponsor deal room.
- Sponsor-level controls exposed to LPs even with elevated permissions — LP role is always read-only on deal operations.

**Open question for Phase 6 design system:** Whether the LP view of the deal page uses the same chrome as the Sponsor view (with hidden tabs) or a visually distinct LP layout. PM recommendation is same chrome, hidden tabs, so LP does not feel like a second-class surface.

---

## Sources

- Phase 1a archive mining findings — `plans/2026-05-24-vertical-slice-prototype.html` (Phase 1a section; Sponsor/LP persona discovery, SDA workflow, capital raise patterns).
- Synthesized from common practitioner workflows in mid-market CRE syndication.
- Domain glossary cross-referenced: `docs/domain/glossary.md` (GP/LP, waterfall, capital call, LP portal, SDA, soft quote, preferred return, promote).
- Customer call insights logged under `product/customers/`.
- Updates require `researcher` agent confirmation against external source or quoted customer call.
