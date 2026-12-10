# Due Diligence (DD) Stage — Deep PRD

**Status:** Draft — P9 deliverable, authored before P10 Stage 1 build
**Version:** 1.0
**Date:** 2026-05-26
**Author:** product-manager agent

---

## Cross-references

| Artifact | Path |
|---|---|
| Master PRD | `product/PRDs/vertical-slice-prototype-prd.md` |
| Stage brief (parent) | `product/PRDs/dd/brief.md` |
| Canonical deal | `product/strategy/canonical-deal.md` |
| Magic moment spec | `product/strategy/magic-moment.md` |
| AI Agent catalog | `product/strategy/ai-agent-catalog.md` |
| SDA anatomy | `product/strategy/sda-v28-anatomy.md` |
| Personas | `docs/domain/personas.md` |
| Deal lifecycle | `docs/domain/deal-lifecycle.md` |
| Glossary | `docs/domain/glossary.md` |
| DD stage mockup | `design/mockups/dd-stage.html` |
| Engineering RFC (data model) | `engineering/rfcs/data-model-rfc.md` |
| Feature index | `feature-index.yaml` |

---

## 1. Overview

### 1.1 What the DD stage is

The DD (Due Diligence) stage is the 30-day period between signed PSA (Purchase and Sale Agreement) and commitment to proceed to closing. It is the highest-friction, highest-stakes stage of any acquisition deal. The Sponsor must simultaneously coordinate four parallel workstreams, each with its own timeline, its own document set, and its own set of people who need access to different subsets of information:

- **Physical inspection track:** Third-party inspectors produce condition reports (structural, mechanical/HVAC, roof, pest) that feed into the Sponsor's go/no-go decision and the capital reserve assumption in the SDA.
- **Lender underwriting track:** Berkadia (Sarah Okafor) underwrites the loan in parallel. They need the lender package — the updated T-12, rent roll, appraisal, and inspection reports. They produce a term sheet (Day 14) and a loan commitment (Day 27).
- **Legal track:** Attorney David Nkemdirim (Crowe & Dunlevy) negotiates the PSA, reviews title exceptions, and tracks the closing checklist. He needs a filtered view of the legal documents without seeing LP commitment data.
- **Title track:** Patricia Weston (First American Title) issues the title commitment, identifies any title exceptions, and coordinates with the attorney. Her domain is narrow — she needs to see the title package and nothing else.

Today, the Sponsor (Marcus Delgado, Westbridge Capital Partners) manages all four tracks through email. Status lives in separate email threads per party. Documents live in Dropbox with no version control. The closing checklist is a Word document emailed around. The result: Marcus spends 30–45 minutes per day chasing status that each party could self-serve if they had structured access.

**The DD stage in this product is a multi-persona document coordination hub.** It gives each party role-gated access to exactly what they need, a live document vault organized by category with AI summarization and risk flagging, and a shared blocking-items panel that tells Marcus — without a single phone call — what is preventing the deal from moving to closing.

### 1.2 Why DD is built first

The DD stage is P10 Stage 1 — the first surface built in the prototype — because:

1. It is the **magic moment screen**. The DD multi-persona doc vault is the surface that makes syndicators say "I need this." See `product/strategy/magic-moment.md` for full rationale.
2. It **exercises every cross-cutting concern** in the product: role-gating, document vault, AI agent output rendering, multi-party status tracking. Every pattern established here is reused in Closing, Asset Management, and all other stages.
3. It is the **highest-friction moment** in the deal lifecycle. A failed DD is the most common reason deals fall out. The product's value proposition is most visceral here.
4. **External validator (Eric Nelson / Shane Brooks, Wild Oak Capital)** will walk through DD first. Getting DD right is the precondition for any external validation session.

### 1.3 Bridgewater Flats DD timeline (canonical deal reference)

| Event | Date |
|---|---|
| PSA executed / DD opens | 2025-10-22 |
| Inspection reports uploaded | 2025-10-28 to 2025-10-29 |
| Phase I Environmental uploaded | 2025-11-01 |
| Title commitment received (First American) | 2025-11-03 |
| Updated rent roll and T-12 uploaded (broker-provided) | 2025-11-02 |
| Lender term sheet received (Berkadia) | 2025-11-05 |
| PSA v3 executed (renovation credit language) | 2025-11-08 |
| 80% DD alert fires (7 days remaining) | 2025-11-14 |
| Appraisal uploaded | 2025-11-17 |
| Loan commitment issued | 2025-11-18 |
| Sponsor clicks "Approve DD — proceed to closing" | 2025-11-20 |
| DD period closes (deadline) | 2025-11-21 |
| Closing target | 2025-12-12 |

---

## 2. Persona priority table

Every PRD must address all six personas. No silent omissions.

| Persona | Role in DD | Visibility |
|---|---|---|
| **Sponsor / GP** | Primary — coordinator of all four parallel tracks; makes go/no-go decision; approves all AI agent outputs | Full deal visibility. Sees all document categories, all checklist items, all blocking items. Controls the "View as" role-switcher. |
| **Broker** | Primary — uploads seller-provided financials (T-12, rent roll, seller disclosures); serves as conduit to seller for information requests; monitors deal progress to protect commission | Sees: their own uploaded docs, deal status indicator (DD in progress / DD complete), the Blockers panel (items assigned to Broker role). Does NOT see: Lender package, attorney legal docs, LP data, SDA model, capital raise progress. |
| **Lender** | Primary — underwrites loan in parallel; consumes lender package; issues term sheet and loan commitment | Sees: Lender Package category (T-12, rent roll, appraisal, COI, inspection reports if shared by Sponsor), their own documents (term sheet, commitment letter), DSCR/financial section of DD Agent summary. Does NOT see: LP data, capital raise, PSA negotiation details, attorney-to-attorney communications, Sponsor internal SDA notes. |
| **Attorney** | Primary — negotiates PSA; reviews title exceptions; tracks closing checklist items | Sees: Legal category (PSA all drafts and final), Title category (title commitment and exceptions), their own blocking items. Does NOT see: LP data, capital raise, Lender package internals, Sponsor internal SDA notes. |
| **Title** | Secondary — issues title commitment; identifies exceptions; uploads documents | Sees: Title category only (title commitment, survey, tax certs, exception documents). Does NOT see: LP data, capital raise, lender package, legal docs beyond what attorney shares, SDA model. |
| **LP Investor** | Hidden — capital raise runs in parallel; LPs do not see DD documents or DD status; they may receive a Sponsor-posted "deal update" in the Investor Portal if Marcus chooses to post one | Sees: Nothing in the DD stage tab. May see a voluntary deal update post if Sponsor publishes one to the Capital Raise / Investor Portal surface. |

---

## 3. Per-persona detailed workflows

### 3.1 Sponsor (Marcus Delgado, Westbridge Capital Partners)

**Entry state:** Marcus arrives at the DD tab from the deal page after the PSA is executed. The SDA is at v2 (LOI-stage model with finalized deal terms). The DD checklist is auto-seeded from the deal template with five category groups and their default items. Zero documents are in the vault.

**Workflow — daily pattern during DD:**

1. **Open DD tab.** Marcus sees the three-pane layout: left pane (document vault, category groups), center pane (selected document or DD Agent summary), right pane (Blockers panel + timeline). The deal header shows: "Bridgewater Flats | DD Stage | 14 days remaining | 72% capital raised." The Blockers panel is immediately visible, showing what is outstanding without any click.

2. **Review new documents.** When a party uploads a document (Patricia uploads the title commitment; Ryan uploads the updated rent roll), Marcus receives an in-app notification. He clicks to open the document and reads the one-sentence AI summary. If the DD Agent has flagged a risk, the flag appears on the document row. For high-severity flags (Red), an acknowledgment prompt appears before Marcus can mark the item reviewed.

3. **Review DD Agent summary.** Marcus opens the DD Agent summary card (one click from the "AI DD Summary" button). He sees risk scores per category (Physical: Yellow — HVAC capex; Environmental: Green; Financial: Green; Legal: Green; Title: Low — 2 exceptions). He reviews the recommended next steps (HVAC: request seller credit or adjust reserve; Title: confirm easement is insurable standard utility easement).

4. **Approve SDA update.** When the updated T-12 and rent roll arrive from Ryan, Marcus triggers the Underwriter Agent to propose an SDA v3 with the verified financials replacing the OM-based estimates. The agent surfaces: "T-12 verified NOI $498,340 vs. SDA v2 assumption $498,000 — delta: +$340 (0.07% — within tolerance). Rent roll confirms 60 units, 2 vacancies, 8 month-to-month leases. No change to SDA key metrics required." Marcus clicks "Accept SDA v3 — lock model." SDA v3 becomes the active underwriting version.

5. **Chase blockers.** The Blockers panel shows which items are outstanding and who owns them. If the HOA lien payoff letter is overdue (assigned to Broker — Ryan Castellano), Marcus can ping Ryan directly from the Blockers panel item. He does not need to open email.

6. **Preview other persona views.** Marcus clicks "View as Lender" in the persona switcher to confirm Sarah Okafor's view is complete — that she can see the full lender package without gaps. He clicks "View as Attorney" to confirm David Nkemdirim sees the PSA drafts and title commitment. He clicks "View as Title" to confirm Patricia Weston's view is limited to her title package items.

7. **Approve DD for closing.** When all required documents are uploaded and all blocking items resolved, the DD Agent surfaces a "Closing readiness report." Marcus reviews the full DD executive summary, acknowledges the HVAC risk (electing to adjust renovation reserve by $75K in SDA instead of requesting seller credit), and clicks "Approve DD — proceed to closing." The deal stage transitions to Closing. DD documents carry forward to the Closing vault automatically — no re-upload.

**Friction resolved:** Marcus no longer spends 30–45 minutes/day chasing status. Each party self-serves their documents. Status is visible in the Blockers panel. The AI synthesizes 28 documents into one executive summary with risk scores.

---

### 3.2 Broker (Ryan Castellano, Marcus & Millichap)

**Entry state:** Ryan is invited to the deal by Marcus post-PSA. He sees the Broker-role view of the DD tab. His primary job in DD is information flow: seller-provided documents to Marcus and the lender.

**Workflow:**

1. **Upload seller-provided documents.** Ryan uploads the updated rent roll (as of October 15, 2025), T-12 operating statement, and any seller disclosures. He sees a "Financial — T-12 & Rent Roll" category in his view and an "Upload" button. Upload is the only write action available to him.

2. **Monitor deal progress.** Ryan sees a simplified status view: which DD categories have received documents (green check) and which are still open (grey dot). He does not see risk scores or the full blocking items panel — he sees only items where the owner is "Broker" (him).

3. **Respond to information requests.** When Marcus flags a missing item that requires a seller response (e.g., HOA lien payoff letter from the seller), Ryan sees a task assigned to his role in the Blockers panel: "HOA lien payoff letter — due Nov 15 — assigned to Broker." He can upload the document directly to that task when received.

4. **Know when DD is done.** Ryan sees a status pill in the deal header: "DD: In Progress" flips to "DD: Complete" when Marcus clicks "Approve DD." This is Ryan's signal that the deal is heading to closing and his commission is protected.

**What Ryan does NOT see:** Lender package documents, lender term sheet, attorney legal docs (PSA), title exceptions (beyond what affects his items), LP data, SDA model, capital raise progress.

**Design note:** Ryan's persona accent color is Green (`#7cb342`). His view uses green persona highlighting. The "Viewing as: Broker" pill appears in the header when Marcus is previewing Ryan's view.

---

### 3.3 Lender (Sarah Okafor, Berkadia Commercial Mortgage)

**Entry state:** Sarah is invited to the deal by Marcus after the LOI is executed. She sees the Lender-role view of the DD tab. Her job is to underwrite the $6.5M loan in parallel with buyer DD.

**Workflow:**

1. **Pull lender package without calling anyone.** Sarah's view opens directly to the Lender Package category. She sees: T-12 (uploaded by Broker), updated rent roll (uploaded by Broker), inspection reports (uploaded by Sponsor), Phase I Environmental (uploaded by Sponsor), and any appraisal. She can download any document with one click. She does not call Ryan or Marcus for documents that are already in the vault.

2. **Track missing items.** Any document in Sarah's lender package that has not yet been uploaded shows as a greyed-out placeholder in her view: "Appraisal — not yet uploaded." She sees a count: "Lender package: 4 of 6 required documents uploaded."

3. **Issue term sheet.** When Sarah issues the Berkadia term sheet, she uploads it directly to the Lender Package category. Marcus sees a notification: "New document uploaded by Lender — Berkadia Term Sheet." The document appears in the vault with Sarah's name and the date. Marcus does not have to chase a PDF via email.

4. **Track underwriting progress.** Sarah's view shows a lender-specific checklist: the conditions she has set for loan commitment. Each condition has a status (open / satisfied). Marcus can see her full conditions list in his Sponsor view. Sarah updates conditions as they are resolved.

5. **Issue loan commitment.** Sarah uploads the Berkadia Loan Commitment Letter on Day 27 (2025-11-18). The document is automatically tagged as "Lender Package — Loan Commitment." This satisfies the "Lender commitment in hand" gating criterion for DD completion. The blocking item "Loan commitment — expected Nov 18" resolves automatically when the document is uploaded.

**What Sarah does NOT see:** LP commitment ledger, capital raise progress, PSA drafts or amendments (legal negotiation between buyer's and seller's counsel), attorney-only communications, Sponsor-internal SDA notes, co-GP equity terms, capital structure above the lender's own position.

**What the lender DOES see that they cannot get today:** A self-serve, always-current view of the lender package without emailing Ryan Castellano. Document recency is shown (upload date visible). No stale PDFs in email.

---

### 3.4 Attorney (David Nkemdirim, Crowe & Dunlevy)

**Entry state:** David is invited to the deal by Marcus at PSA execution. He sees the Attorney-role view of the DD tab. His job is legal review: PSA negotiation, title exception review, and seeding the closing checklist.

**Workflow:**

1. **Access legal documents in vault.** David's view shows two categories: Legal (PSA and amendments) and Title (commitment and exceptions). He does not see Physical, Environmental, Financial, or Lender categories by default. Sponsor can grant expanded access if needed (e.g., sharing the inspection report if it has legal implications).

2. **Track PSA revisions.** David uploads PSA drafts in sequence. The vault maintains version history. The current draft is badged "CURRENT DRAFT." When the PSA is executed (signed by both parties), David uploads the signed version and marks it as "Signed." The signed badge replaces the draft badge. There is no ambiguity about which version is final.

3. **Review title exceptions.** David sees the title commitment Patricia uploaded, along with any title exception documents. In the Bridgewater Flats case: Exception 1 is a utility easement (OGE easement on NE corner — David marks this "Insurable — standard utility easement, no action required"). Exception 2 is an old HOA lien (David flags this as "Blocking — seller must provide payoff letter before closing"). This creates a Blocker item assigned to the Broker role.

4. **Mark closing checklist items.** David has a subset of the closing checklist visible in his view: his items (legal opinion, entity resolutions, PSA). He marks each item as "complete" when done. These completions appear in Marcus's full closing checklist view.

5. **See only his items in blocking.** David's Blockers panel shows items in his domain: the HOA lien payoff letter (which he flagged), open PSA items, any legal review items the lender flagged. He does not see lender's internal conditions list or the Sponsor's capital raise blockers.

**What David does NOT see:** LP data, capital raise surface, lender financial analysis, Broker-uploaded documents (beyond what is shared to Legal or Title categories), Sponsor-internal SDA notes, co-GP equity terms.

**Design note:** Attorney accent color is Indigo (`#7e57c2`). The "Viewing as: Attorney" persona preview shows only Legal and Title categories, with the Physical/Environmental/Financial/Lender categories visually collapsed and marked "Not visible in Attorney view."

---

### 3.5 Title (Patricia Weston, First American Title)

**Entry state:** Patricia is invited to the deal by Marcus or David at PSA execution. She sees the Title-role view of the DD tab, which is the most narrow view of any persona.

**Workflow:**

1. **Upload title commitment.** Patricia uploads the First American title commitment to the Title category. This is the primary action she takes in DD. The upload triggers a notification to Marcus and David.

2. **See exceptions flagged.** The title commitment includes two exceptions (OGE easement and HOA lien). The DD Agent reads the commitment and extracts the exceptions into the structured exceptions list. Patricia can see which exceptions David has flagged (the HOA lien as Blocking) and which he has cleared (the OGE easement as insurable).

3. **Coordinate with attorney on exceptions.** Patricia sees David's notes on the exceptions in the Title category view. If the HOA lien is cleared (seller provides a payoff letter and it is recorded), Patricia marks the exception resolved. This updates the blocking item status in Marcus's view.

4. **See closing timeline.** Patricia sees the closing target date (2025-12-12) and a simplified timeline showing the milestones that affect her work: DD clear date, funding date, recording date.

**What Patricia does NOT see:** LP data, capital raise, SDA model, underwriting tab, lender package, legal PSA drafts, physical or environmental inspection reports, financial documents (T-12, rent roll). Her view is strictly the title package — the narrowest persona scope in the prototype.

---

## 4. UI component specifications

### 4.1 Deal chrome (shared across all stages)

The deal chrome is the sticky header present on every stage view. At DD stage, it shows:

- **Deal name:** Bridgewater Flats
- **Stage breadcrumb:** Stage strip showing all six stages (Sourcing complete, LOI complete, DD active, Closing, Asset Mgmt, Exit) with appropriate status indicators. Completed stages show a green dot. Active stage shows sponsor accent color (rose-crimson `#e0546b`).
- **DD countdown:** "14 days remaining" — displayed as a countdown from DD open date to DD close date (2025-10-22 to 2025-11-21). When fewer than 7 days remain, the countdown chip shifts from neutral to amber (`--color-warn`).
- **Capital raise progress:** "72% capital raised" — a persistent progress indicator that shows LP equity committed vs. $2.5M target. Present in the deal chrome at all stages during the active raise period.
- **Persona switcher:** Pill buttons for each active persona in this stage: Sponsor (active), Broker, Lender, Attorney, Title. LP Investor pill is present but visually muted (LP Investor is Hidden in DD — clicking it shows a tooltip: "LP Investors do not have a view in the DD stage. Capital raise runs in parallel on the Capital Raise surface.").
- **Deal tabs:** Documents (default active), Underwriting, Capital Raise (visible to Sponsor only), Parties, Activity.

The deal chrome is specified in `design/mockups/dd-stage.html` — the P10 engineer should bind the stage-strip, countdown, and persona-switcher to live state.

**P10 data bindings:**
- `deal.ddDeadline` → countdown calculation
- `deal.capitalRaise.committedAmount / deal.capitalRaise.targetAmount` → progress percentage
- `currentUser.personaType` → which persona pill is active by default
- `deal.stage` → which stage-strip item has `is-active` class

---

### 4.2 Three-pane shell

The DD stage uses a three-pane layout: `240px left | 1fr center | 280px right`. This is the primary layout established in `design/mockups/dd-stage.html` and defines the pattern for all subsequent stage views.

**Left pane — Document vault (240px fixed width):**
- A scrollable list of document categories, each collapsible.
- The default state is all categories expanded, sorted by category order (Physical, Environmental, Financial, Legal, Lender, Title, Seller Disclosures).
- Each category shows a document count badge (e.g., "Physical (6)").
- Within each category, documents are listed in reverse chronological order (most recent first).
- A small upload icon button in the toolbar at the top of the left pane opens the upload flow.
- Documents visible in the left pane list depend on the active persona view (if viewing as Lender, only Lender-visible categories and documents appear; other categories collapse and are labeled "Not visible in [Persona] view").

**Center pane — Document detail or DD Summary:**
- Default state when no document is selected: the DD Agent summary card, showing the five risk-score categories, the blocking items count, and the "Review full summary" button.
- When a document row is clicked in the left pane: the center pane transitions (150ms fade) to the document detail view. Shows: document name, category badge, uploaded by, uploaded at, version number, signed badge (if applicable), risk flag (if flagged by DD Agent), full AI summary text (not just the one-sentence triage summary — this is the full document-level summary from the agent), and a "Download" button.
- For PSA documents with version history: the center pane shows a version history panel below the document detail, listing all PSA versions with their status (Draft v1, Draft v2 — superseded, Draft v3 — CURRENT, Signed — FINAL). The signed final is always the top entry once it exists.

**Right pane — Blockers panel + timeline (280px fixed width):**
- Always visible; not collapsible. This is intentional — the Sponsor is always aware of what is blocking.
- Top section: "Blockers" header with a count badge (e.g., "3 blocking"). Each blocker shows: document or action name, assignee persona (color-coded), due date, and overdue indicator (if past due date, badge shifts to `--color-danger` red).
- A blocker item can be clicked to expand it and show: description, assigned persona and party name, due date, option to ping the assigned party (sends an in-app notification), and option to mark as "Accepted risk" (requires a note from Sponsor).
- Bottom section: "Timeline" mini-view. Shows six key dates as a vertical timeline: DD open (2025-10-22, checked), Lender term sheet (2025-11-05, checked), Loan commitment expected (2025-11-18, upcoming), DD deadline (2025-11-21, upcoming with countdown), Closing target (2025-12-12), Closing date (2025-12-12). Dates that have passed show a filled circle (green). Upcoming dates show an open circle with the date. Today's position on the timeline is indicated by a subtle horizontal rule.

**P10 data bindings:**
- `deal.ddChecklist.items.filter(i => i.status === 'blocking')` → right pane blocker list
- `deal.documents` → left pane document list, filtered by `currentView.personaType`
- `selectedDocumentId` → center pane content
- `deal.timeline` → right pane timeline dates

---

### 4.3 DD checklist panel

The DD checklist is the authoritative list of items required to complete DD. It lives in the Sponsor's view of the DD tab (also accessible as a separate sub-view from the "Checklist" link in the deal tabs).

**Category groupings (default template for a 60-unit multifamily DD):**

| Category | Default items |
|---|---|
| Physical | Property Condition Report; Structural Inspection; Roof Inspection; HVAC / Mechanical Inspection; Pest Inspection; ADA compliance review |
| Environmental | Phase I ESA; Phase II ESA (conditional — triggered if Phase I flags a REC) |
| Financial | Updated rent roll (within 30 days of close); Verified T-12; Bank statements (3 months, to verify T-12); Appraisal |
| Legal | PSA executed; All PSA amendments (if any); Seller entity documents (certificate of good standing, entity resolutions to sell) |
| Lender | Lender term sheet; Loan commitment letter; All lender conditions list; COI (Certificate of Insurance) naming lender |
| Title | Title commitment; Survey (ALTA/NSPS); Tax certificate (confirming no delinquent taxes); Recorded easement documents (for each title exception) |

Each checklist item has the following fields rendered as a row:

```
[Status icon]  [Item name]                [Assigned persona badge]  [Due date]  [Document link if uploaded]
```

Status icons:
- Grey dot — not started
- Amber dot — in progress / document uploaded but not reviewed
- Green check — complete (document uploaded AND reviewed / marked complete by Sponsor or assigned persona)
- Red X with "BLOCKING" label — explicitly marked as blocking by Sponsor or DD Agent

**Assignee badges:** Each item is assigned to a persona. The badge uses persona accent colors: Sponsor (rose-crimson), Broker (green), Lender (amber), Attorney (indigo), Title (teal). The assignee label shows the party name, not just the persona type (e.g., "Patricia Weston" not just "Title") when the party is known.

**Due date prominence:** The due date column is present on every row. Items with due dates within 3 days show the date in amber. Items past their due date show in red with an "Overdue" indicator.

**Sponsor customization:** Sponsor can add items to any category (e.g., adding a "Pest inspection — vendor quote" item to Physical if the property condition report flagged a concern). Sponsor can also remove optional items from the template (e.g., if ADA review is not required for this property type). Required items (marked with a lock icon) cannot be removed.

**P10 data bindings:**
- `deal.ddChecklist.items` → checklist rows
- `item.status` → status icon
- `item.assignedPersona` → badge color and party name
- `item.dueDate` → due date display and overdue logic
- `item.linkedDocumentId` → document link

---

### 4.4 Document vault — multi-persona filtered view

The document vault at DD stage is the core of the magic moment screen. Full spec is in §4.2 (left pane) above, but the document row component deserves its own spec.

**Document row structure:**

```
[Category badge]  [Document name]                    [Uploaded by]  [Date]  [Signed badge / Draft badge]  [Risk flag]
                  [One-sentence AI triage summary]
```

**Category badge:** A colored pill using design-system badge tokens: `PHYSICAL`, `ENVIRONMENTAL`, `FINANCIAL`, `LEGAL`, `LENDER`, `TITLE`, `SELLER`. Color is neutral (uses `--color-surface-3` background, `--color-text-muted` text) so the badge is informational without dominating.

**Document name:** The primary clickable element. Weight 500, `--color-text`. Clicking opens the document detail in the center pane.

**Uploaded by:** The uploader's display name. If the uploader is a known party (Ryan Castellano, Sarah Okafor, David Nkemdirim, Patricia Weston, Marcus Delgado), show their name. If uploaded by an inspector or external firm, show the firm name.

**Date:** Upload date in `MMM DD` format (e.g., "Nov 02"). Hover shows full timestamp.

**Signed badge:** Present only for documents that have been explicitly marked as signed. Uses `badge-signed` token: green background, green text, checkmark icon. Text: "Signed." The presence of this badge answers the Attorney's primary question ("is this the signed version?") without opening the document.

**Draft badge:** For documents in an active revision cycle (PSA), the non-final versions carry `badge-draft` (amber). The current draft carries a "Current Draft" label. Superseded drafts carry `badge-superseded` (dim grey).

**Risk flag:** A colored indicator placed to the right of the signed/draft badge. Present only when the DD Agent has flagged this document with a risk finding.
- Green (or no flag) — no risk finding or finding is resolved.
- Amber `[!] Low` — finding present but not blocking.
- Orange `[!] Medium` — finding present; Sponsor attention recommended.
- Red `[!] High` — finding present; explicit Sponsor acknowledgment required before marking DD item complete.

**One-sentence AI summary:** Displayed as a second line under the document name, in `--color-text-muted` at 12px. This is not an expandable accordion — it is always visible as a triage tool. Example: "HVAC units approaching end of useful life; $60–80K replacement capex expected by Year 3." The full document-level AI summary (several sentences) appears in the center pane when the document row is clicked.

**Persona-filtered view behavior:**
- In Sponsor view: all categories visible; all documents visible.
- In Lender view: only Lender Package category documents visible (T-12, rent roll, appraisal, inspection reports if shared, term sheet, commitment letter). Physical/Environmental/Financial rows are visible to the Lender if the Sponsor has explicitly added them to the Lender Package (which Sponsor does for inspections). Legal and Title categories are not visible to Lender.
- In Broker view: only documents that Ryan uploaded are visible to him, plus a "Documents received" count for categories he does not have access to.
- In Attorney view: Legal and Title categories. Physical/Environmental/Financial/Lender categories are not visible.
- In Title view: Title category only.

**Persona-filtered view indicator:** When any persona other than Sponsor is the active view, a banner appears above the document list: "Viewing as [Persona Name] — [N] of [Total] documents visible in this view." This tells the Sponsor exactly what the other party sees, without ambiguity.

---

### 4.5 Blockers panel

The Blockers panel is always visible in the right pane at DD stage. It surfaces the items explicitly marked as "blocking" — meaning the deal cannot move to closing until they are resolved.

**Panel anatomy:**

```
[Blockers header]  [N blocking]

[Item 1]
  [!] HOA lien payoff letter
  Broker  ·  Ryan Castellano  ·  Due Nov 15  [Overdue badge if past due]
  [Ping Ryan]  [Mark as accepted risk]

[Item 2]
  [!] Loan commitment letter
  Lender  ·  Sarah Okafor  ·  Due Nov 18  [N days remaining]
  [Ping Sarah]

[Item 3]
  [!] COI upload
  Sponsor  ·  Marcus Delgado  ·  Due Nov 18  [N days remaining]
  [Upload COI]
```

**What counts as a blocker:** Items are surfaced in the Blockers panel when:
1. The DD Agent automatically classifies a risk as "blocking" (e.g., Phase II Environmental required before closing).
2. A checklist item has been manually marked "Blocking" by the Sponsor.
3. A checklist item is overdue (past its due date and not yet complete).
4. A lender condition is flagged as unsatisfied within 7 days of the DD deadline.

**Blocker ownership:** Each blocker is assigned to exactly one persona. The persona determines who sees it in their own view (each persona sees their own blockers in their role-filtered view). The Sponsor sees all blockers regardless of assignment.

**Accepted risk:** The Sponsor can mark any blocker as "Accepted risk — not blocking" with a required note. This removes it from the blocking count and records the Sponsor's decision in the AI Agent Action log. Example: "HVAC capex — accepted risk. Adjusting renovation reserve by $75K in SDA. No seller credit requested." This action cannot be undone without Sponsor reversal.

**Design constraint:** The Blockers panel is always visible in the right pane — not a click-to-reveal. Syndicators in DD are conditioned to look for what is blocking. Making it effortless to find is a core design requirement from the magic moment spec.

---

### 4.6 DD Agent summary card

The DD Agent summary card is the modal or full-center-pane view that opens when Marcus clicks "AI DD Summary." It synthesizes all documents and produces an executive-level risk view.

**Summary card anatomy:**

```
DD Summary — Bridgewater Flats
Generated by DD Agent  |  Based on [N] documents  |  [Date generated]

Risk score by category:
  [Category]          [Score]          [One-line rationale]
  Physical:           MEDIUM           HVAC units approaching end of useful life ($60–80K capex by Year 3)
  Environmental:      CLEAR            Phase I found no recognized environmental conditions
  Financial:          LOW              T-12 NOI within 1% of OM pro forma; updated rent roll consistent
  Legal:              LOW              PSA v3 executed; all open items resolved per attorney
  Title:              LOW              2 exceptions; OGE easement insurable; HOA lien payoff letter pending

Blocking items ([N]):
  [List of blocking items, same format as right-pane panel]

Recommended next steps:
  [Ordered list of agent recommendations with confidence indicators]

Documents reviewed:
  [Count] documents processed  |  [Count] flagged  |  [Date of last document processed]

[Approve DD — proceed to closing]   [Extend DD period]   [Walk away]
```

**Risk score levels and their meaning:**

| Score | Color | Definition |
|---|---|---|
| CLEAR | Green | No findings in this category. Standard completion confirmed. |
| LOW | Green (lighter) | Minor findings present; none blocking; attorney or Sponsor has acknowledged. |
| MEDIUM | Amber | Findings require Sponsor decision (e.g., accept as-is, request credit, adjust SDA). Not blocking by default but may become blocking if unaddressed. |
| HIGH | Orange | Significant findings that may affect deal economics, loan terms, or legality. Sponsor explicit acknowledgment required. Deal should not proceed to closing without Sponsor decision. |
| RED | Red | Critical finding. Examples: Phase II Environmental required; lender has withdrawn commitment; title has an uninsurable defect. Deal cannot proceed to closing without Sponsor-initiated escalation path. |

**Confidence indicators:** Each category score shows a confidence bar: High (solid fill), Medium (half fill), Low (outlined). Low confidence appears when the DD Agent could not fully parse a document in that category (e.g., a poor-scan appraisal). Low-confidence scores are labeled: "Confidence: Low — appraisal could not be fully parsed. Review manually."

**"Approve DD" gate:** The "Approve DD — proceed to closing" CTA is the stage transition trigger. It is only active (not grayed out) when: (a) all required checklist items are in "complete" or "accepted risk" status, and (b) the Sponsor has acknowledged all HIGH and RED findings. The button is disabled with tooltip "N blocking items remain unresolved" if the conditions are not met.

---

### 4.7 Timeline mini-view

The timeline mini-view in the right pane below the Blockers panel provides a compact chronological view of DD milestones.

**Bridgewater Flats specific timeline (as displayed in DD view):**

```
  ● Oct 22   DD opens (PSA executed)  [complete]
  ● Nov 02   Updated financials received  [complete]
  ● Nov 05   Lender term sheet received  [complete]
  ○ Nov 15   HOA lien payoff letter due  [OVERDUE — 3 days past]
  ○ Nov 18   Loan commitment expected
  ○ Nov 18   COI due
  ○ Nov 21   DD deadline  [14 days remaining]
  —————
  ○ Dec 12   Target closing
```

Passed dates: filled circle (green). Overdue items: filled circle (red). Upcoming items: open circle. Today's position: a thin horizontal rule across the timeline.

---

### 4.8 Persona filter toggles ("View as" switcher)

The persona switcher in the deal chrome serves two purposes: (1) for the Sponsor to preview how other personas see the DD stage, and (2) as the primary mechanism to demonstrate multi-persona access control in a demo.

**Switcher behavior:**
- Clicking a persona pill in the switcher (e.g., "Lender") transitions the entire three-pane view to the Lender-filtered view.
- The document vault left pane re-renders showing only Lender-visible documents.
- The center pane shows a lender-appropriate landing state.
- The right pane shows blockers assigned to the Lender persona.
- A persistent "Viewing as: Lender" banner appears across the top of the content area (below the deal chrome) with a "Return to Sponsor view" link.

**Persona previews are read-only:** The Sponsor cannot take actions (upload, approve, mark complete) while in a "View as" persona preview. All interactive elements are disabled in preview mode with tooltip "Actions are disabled in persona preview."

**LP Investor pill behavior:** Clicking the LP Investor pill shows a full-pane informational state: "LP Investors do not see the DD stage. Their view is the Capital Raise surface and Investor Portal. Switch to Capital Raise to see what LPs see." This educates the Sponsor on the data boundary without a confusing empty state.

---

## 5. AI Agent specifications (DD Agent)

### 5.1 DD Agent summary

| Field | Value |
|---|---|
| Agent name | DD Agent |
| Stages active | DD (primary); available at Closing for cross-reference |
| Primary user | Sponsor / GP (Marcus Delgado) |
| Secondary users | Lender (Sarah Okafor) — sees financial/covenant section of DD summary; Attorney (David Nkemdirim) — sees legal/title section; Broker (Ryan Castellano) — sees deal status only ("DD in progress / complete") |
| Build priority | P2 — ship second; supports the magic-moment screen |
| Full specification | `product/strategy/ai-agent-catalog.md` §Agent 2 |

### 5.2 Input/output schema

**Input schema (JSON — engineering reference for MSW mock data):**

```json
{
  "agentType": "dd-agent",
  "dealId": "bridgewater-flats",
  "runAt": "2025-11-10T09:15:00Z",
  "inputs": {
    "documents": [
      {
        "documentId": "doc-001",
        "category": "physical",
        "subcategory": "hvac-mechanical",
        "filename": "Bridgewater_HVAC_Inspection_Oct28.pdf",
        "uploadedAt": "2025-10-28T14:30:00Z",
        "uploadedBy": "sponsor",
        "partyName": "Marcus Delgado",
        "ocrConfidence": "high",
        "extractedText": "..."
      },
      {
        "documentId": "doc-002",
        "category": "physical",
        "subcategory": "structural",
        "filename": "Bridgewater_Structural_Inspection_Oct29.pdf",
        "uploadedAt": "2025-10-29T11:00:00Z",
        "uploadedBy": "sponsor",
        "partyName": "Marcus Delgado",
        "ocrConfidence": "high",
        "extractedText": "..."
      },
      {
        "documentId": "doc-003",
        "category": "environmental",
        "subcategory": "phase-i",
        "filename": "Bridgewater_PhaseI_ESA_Nov01.pdf",
        "uploadedAt": "2025-11-01T09:00:00Z",
        "uploadedBy": "sponsor",
        "partyName": "Marcus Delgado",
        "ocrConfidence": "high",
        "extractedText": "..."
      },
      {
        "documentId": "doc-004",
        "category": "financial",
        "subcategory": "rent-roll",
        "filename": "BW_Rent_Roll_Oct15_2025.pdf",
        "uploadedAt": "2025-11-02T10:15:00Z",
        "uploadedBy": "broker",
        "partyName": "Ryan Castellano",
        "ocrConfidence": "high",
        "extractedText": "..."
      },
      {
        "documentId": "doc-005",
        "category": "financial",
        "subcategory": "t12",
        "filename": "BW_T12_Operating_Statement.pdf",
        "uploadedAt": "2025-11-02T10:20:00Z",
        "uploadedBy": "broker",
        "partyName": "Ryan Castellano",
        "ocrConfidence": "high",
        "extractedText": "..."
      },
      {
        "documentId": "doc-006",
        "category": "legal",
        "subcategory": "psa",
        "filename": "Bridgewater_PSA_v3_Executed.pdf",
        "uploadedAt": "2025-11-08T16:45:00Z",
        "uploadedBy": "attorney",
        "partyName": "David Nkemdirim",
        "ocrConfidence": "high",
        "extractedText": "...",
        "isSigned": true,
        "signedAt": "2025-11-08T16:45:00Z"
      },
      {
        "documentId": "doc-007",
        "category": "lender",
        "subcategory": "term-sheet",
        "filename": "Berkadia_TermSheet_Signed_Nov05.pdf",
        "uploadedAt": "2025-11-05T13:00:00Z",
        "uploadedBy": "lender",
        "partyName": "Sarah Okafor",
        "ocrConfidence": "high",
        "extractedText": "...",
        "isSigned": true,
        "signedAt": "2025-11-05T13:00:00Z"
      },
      {
        "documentId": "doc-008",
        "category": "title",
        "subcategory": "title-commitment",
        "filename": "FirstAmerican_TitleCommitment_Nov03.pdf",
        "uploadedAt": "2025-11-03T11:30:00Z",
        "uploadedBy": "title",
        "partyName": "Patricia Weston",
        "ocrConfidence": "high",
        "extractedText": "..."
      }
    ],
    "sdaVersion": {
      "versionId": "sda-v2",
      "noi": 498000,
      "rentRollUnits": 60,
      "avgRent": 875,
      "vacancyRate": 0.06
    },
    "ddDeadline": "2025-11-21",
    "dealId": "bridgewater-flats"
  }
}
```

**Output schema (JSON — engineering reference for MSW mock response):**

```json
{
  "agentType": "dd-agent",
  "dealId": "bridgewater-flats",
  "runAt": "2025-11-10T09:15:00Z",
  "status": "complete",
  "requiresSponsorApproval": false,
  "summary": {
    "overallRiskLevel": "medium",
    "documentsReviewed": 8,
    "documentsFlagged": 3,
    "lastDocumentProcessed": "2025-11-08T16:45:00Z",
    "categoryScores": [
      {
        "category": "physical",
        "score": "medium",
        "confidence": "high",
        "rationale": "HVAC units approaching end of useful life; $60–80K replacement capex expected by Year 3. All other systems: Green.",
        "recommendedAction": "Request $60–80K seller credit or increase renovation reserve in SDA by $75K.",
        "requiresAcknowledgment": false
      },
      {
        "category": "environmental",
        "score": "clear",
        "confidence": "high",
        "rationale": "Phase I ESA found no recognized environmental conditions. 30-year site history clear.",
        "recommendedAction": null,
        "requiresAcknowledgment": false
      },
      {
        "category": "financial",
        "score": "low",
        "confidence": "high",
        "rationale": "T-12 verified NOI $498,340 — within 1% of SDA assumption $498,000. Rent roll: 60 units, avg rent $876, 2 vacancies, 8 month-to-month leases. Variance within acceptable range.",
        "recommendedAction": "Accept verified financials. Trigger SDA v3 update with rent roll correction.",
        "requiresAcknowledgment": false
      },
      {
        "category": "legal",
        "score": "low",
        "confidence": "high",
        "rationale": "PSA v3 executed (signed by all parties 2025-11-08). All PSA open items resolved. $500K renovation credit language incorporated.",
        "recommendedAction": null,
        "requiresAcknowledgment": false
      },
      {
        "category": "title",
        "score": "low",
        "confidence": "high",
        "rationale": "2 title exceptions. OGE easement: standard utility easement, insurable with standard endorsement — attorney has confirmed. HOA lien: payoff letter not yet received from seller.",
        "recommendedAction": "Chase seller (via Broker) for HOA lien payoff letter. Required before closing.",
        "requiresAcknowledgment": false
      },
      {
        "category": "lender",
        "score": "clear",
        "confidence": "high",
        "rationale": "Berkadia term sheet received and signed. $6.5M at 4.75%, 65% LTV, 25-year amortization. DSCR (stabilized): 1.38x — above 1.20 covenant floor. Loan commitment expected by 2025-11-18.",
        "recommendedAction": null,
        "requiresAcknowledgment": false
      }
    ],
    "blockingItems": [
      {
        "itemId": "block-001",
        "description": "HOA lien payoff letter — not yet received from seller",
        "assignedPersona": "broker",
        "assignedPartyName": "Ryan Castellano",
        "dueDate": "2025-11-15",
        "status": "open",
        "overdueAt": null
      },
      {
        "itemId": "block-002",
        "description": "Loan commitment letter — pending from Berkadia",
        "assignedPersona": "lender",
        "assignedPartyName": "Sarah Okafor",
        "dueDate": "2025-11-18",
        "status": "open",
        "overdueAt": null
      },
      {
        "itemId": "block-003",
        "description": "Certificate of Insurance (COI) — not yet uploaded",
        "assignedPersona": "sponsor",
        "assignedPartyName": "Marcus Delgado",
        "dueDate": "2025-11-18",
        "status": "open",
        "overdueAt": null
      }
    ],
    "recommendedNextSteps": [
      {
        "step": 1,
        "action": "Chase Ryan Castellano for HOA lien payoff letter from seller — due 2025-11-15.",
        "urgency": "high",
        "assignedTo": "sponsor"
      },
      {
        "step": 2,
        "action": "Decide HVAC capex approach: (a) request $60–80K seller credit in PSA amendment, or (b) increase renovation reserve by $75K in SDA v3. No seller credit if SDA adjustment preferred.",
        "urgency": "medium",
        "assignedTo": "sponsor"
      },
      {
        "step": 3,
        "action": "Upload COI naming Berkadia as additional insured — required for loan commitment.",
        "urgency": "medium",
        "assignedTo": "sponsor"
      }
    ],
    "perDocumentSummaries": [
      {
        "documentId": "doc-001",
        "teaserSummary": "Roof replaced 2019; HVAC 60% past useful life; inspector recommends $85K capital reserve.",
        "fullSummary": "Property condition report for Bridgewater Flats dated October 28, 2025. Roof: replaced 2019, estimated 11 years remaining useful life — Good. Structural: no deficiencies noted — Good. HVAC: 15-year-old rooftop units across all 4 wings. Estimated remaining useful life 5 years. Replacement cost estimated $60,000–$80,000. Inspector recommends budgeting $85,000 capital reserve including contingency. Electrical: panel updated 2018, no issues. Plumbing: original supply lines, no active leaks, low pressure in 3 units flagged for repair. Overall: Good with HVAC note.",
        "riskFlag": {
          "level": "medium",
          "category": "physical",
          "flagText": "HVAC capex $60–80K expected by Year 3"
        }
      },
      {
        "documentId": "doc-004",
        "teaserSummary": "60 units; avg rent $876; 2 units vacant; 8 units month-to-month.",
        "fullSummary": "Updated rent roll as of October 15, 2025. 60 total units: 30 × 1BR/1BA ($850/month avg), 24 × 2BR/2BA ($895/month avg), 6 × 2BR/2BA with den ($920/month avg). Overall average: $876/month vs. SDA assumption $875/month — delta +$1/month (immaterial). 2 units vacant (Units 14B and 22A). 8 units month-to-month (lease expirations in next 60 days — risk of turnover during renovation program). No eviction proceedings noted.",
        "riskFlag": {
          "level": "low",
          "category": "financial",
          "flagText": "8 month-to-month leases — turnover risk during renovation"
        }
      }
    ]
  }
}
```

### 5.3 Confidence scoring rules

Confidence scores operate at two levels: per-document (OCR/extraction quality) and per-category (synthesis quality). The rule set below defines how the agent assigns scores in MSW mock data and how the production agent should behave.

**Per-document confidence:**

| Level | Definition | Display |
|---|---|---|
| High | OCR succeeded; document is machine-readable PDF; extracted values match expected schema; no conflicts with other documents | Solid confidence bar; no label |
| Medium | OCR succeeded but some fields inferred (e.g., month labels not explicit in T-12 columns; rent roll column order ambiguous); or two documents have minor conflicts within acceptable range | Half-fill confidence bar; label: "Some fields inferred — review" |
| Low | OCR failed on critical sections; document is image-only scan; handwritten values; significant conflict with another document; or critical fields entirely absent | Outlined confidence bar; label: "Manual review required"; field values shown with "LOW CONFIDENCE" tag |

**Per-category risk score logic:**

The category risk score is derived from the set of documents in that category. The agent uses the following decision table:

| Condition | Score |
|---|---|
| All documents present, all findings within normal parameters, no conflicts | CLEAR |
| All documents present, minor findings noted but professionally reviewed and resolved | LOW |
| Documents present but findings require Sponsor decision (capex, credit request, insurance issue) | MEDIUM |
| A significant finding that materially affects deal economics, loan terms, or requires additional study (Phase II, re-appraisal) | HIGH |
| A critical unresolved finding that cannot proceed to closing without resolution (Phase II triggered and results are not back; title defect that cannot be insured; lender withdrawal) | RED |

**Override by attorney or sponsor:** Any category score can be overridden by the Sponsor (with a required note logged to the AI Agent Action record). The override does not change the agent's underlying score — it records the Sponsor's decision to proceed despite the flag. Both the original score and the override are visible in the history.

### 5.4 Human approval gate

**Three-checkpoint approval workflow (per AI agent catalog):**

**Checkpoint 1 — Per-report notification (informational):**
Trigger: A new document is uploaded to the DD vault and processed by the DD Agent.
User sees: In-app notification (banner in deal chrome): "New document processed: [Document name]. DD summary updated — see Physical category." Notification links directly to the updated category row in the summary card.
Required action: None, unless the finding is HIGH or RED. For HIGH/RED findings, a modal appears: "DD Agent flagged a HIGH risk finding in [Category]. Review required before proceeding with DD checklist items in this category." Sponsor must click "Reviewed — I understand this finding" to dismiss.
Cannot skip: For HIGH/RED only.

**Checkpoint 2 — 80% DD completion alert:**
Trigger: Agent detects that 4 of 5 required checklist categories have at least one uploaded document AND the DD deadline is within 7 days.
User sees: "DD approaching deadline (Nov 21, 7 days). Unresolved items: [list with assignee and days remaining]. Recommend: [action per item]."
Required action: Sponsor reviews and acts on each unresolved item or flags as "Accepted risk."
Cannot skip: No — this is an alert, not a gate. But Sponsor acknowledgment is logged.

**Checkpoint 3 — DD completion gate:**
Trigger: Sponsor manually clicks "Review DD for closing readiness."
User sees: Full DD executive summary modal. Overall risk level. All category scores. All blocking items with current status. Completeness checklist. Three action buttons: "Approve DD — proceed to closing" / "Extend DD period" / "Walk away."
Required action: Sponsor must click one of the three actions. No timeout — the gate stays open until Sponsor acts. "Approve DD" is the stage transition trigger.
Cannot skip: Yes — the deal cannot move to Closing stage without one of the three actions being recorded with Sponsor identity and timestamp.

---

## 6. Data requirements

### 6.1 Documents required for DD to be considered "complete"

These are the documents that must be present (uploaded AND in "complete" or "accepted risk" status on the checklist) before the Sponsor can click "Approve DD — proceed to closing." An item in "accepted risk" status counts as complete only if the Sponsor has explicitly acknowledged the risk with a note.

| Document | Category | Uploaded by | Required for "complete" |
|---|---|---|---|
| Property Condition Report (full inspection) | Physical | Sponsor | Yes |
| Phase I Environmental Site Assessment | Environmental | Sponsor | Yes |
| Updated rent roll (within 30 days of DD open date) | Financial | Broker | Yes |
| Verified T-12 operating statement | Financial | Broker | Yes |
| Executed PSA (signed by both parties) | Legal | Attorney | Yes — gating criterion to have entered DD at all |
| Lender term sheet | Lender | Lender | Yes |
| Loan commitment letter | Lender | Lender | Yes |
| Title commitment | Title | Title | Yes |
| Survey (ALTA/NSPS) | Title | Title or Sponsor | Yes (required for loan commitment in most agency programs) |
| Pest inspection | Physical | Sponsor | Yes (required if property condition report notes any evidence of wood-boring insects; otherwise: conditional) |
| Phase II Environmental | Environmental | Sponsor | Conditional — required only if Phase I finds a Recognized Environmental Condition (REC) |

For Bridgewater Flats specifically:
- Phase II Environmental is NOT required (Phase I found no RECs — clear).
- Pest inspection IS required (Structural inspection noted possible evidence in garage framing — see AI agent catalog walkthrough).
- Appraisal is listed under Lender intake but technically an optional-for-buyer item — required by Berkadia for loan commitment.

### 6.2 Optional documents (nice to have)

These documents add context and are accepted by the vault but do not block DD completion.

| Document | Category | Why optional |
|---|---|---|
| Roof inspection certificate | Physical | Usually part of the Property Condition Report; can be separate for older properties |
| Seller's prior inspection reports | Physical | Helpful for comparison; seller not always required to provide |
| Seismic or structural engineering study | Physical | Required in high-seismic zones; Oklahoma City is low-seismic risk |
| COI (Certificate of Insurance) | Lender | Required for loan commitment but technically belongs to closing stage; brought forward to DD if lender requests it early |
| Bank statements (3 months) | Financial | Support T-12 verification; often provided voluntarily; not always required |
| Lease abstracts | Financial | Summary of individual lease terms; helpful for due diligence on lease-up properties; not required for standard value-add |
| Seller's entity documents | Legal | Certificate of good standing, entity resolution to sell; required for closing, acceptable to defer |
| Seller disclosure form | Seller Disclosures | Required by Oklahoma law but handled by attorney; appears in vault for reference |

### 6.3 SDA field dependencies (which T-12 / rent roll fields trigger SDA update)

When the Broker uploads the verified T-12 and rent roll during DD, the DD Agent compares these against the SDA v2 (LOI-stage model) and flags fields that have changed. The Underwriter Agent then proposes a new SDA version (v3) for Sponsor approval.

**Fields that trigger SDA update when they change beyond the tolerance thresholds:**

| Source document | Field | SDA tab | Tolerance before trigger |
|---|---|---|---|
| T-12 | Total effective gross income (EGI) | Income / Expenses | >2% variance from SDA assumption |
| T-12 | Total operating expenses | Income / Expenses | >3% variance from SDA assumption |
| T-12 | Net Operating Income (NOI) | Income / Expenses | >2% variance ($10,000 absolute minimum) |
| T-12 | Individual expense line items (taxes, insurance, management fee) | Income / Expenses | >5% variance on any single line |
| Rent roll | Average rent per unit | Income / Rent Roll | >$10/unit/month variance |
| Rent roll | Unit count (total leasable units) | Property Info | Any discrepancy — always triggers review |
| Rent roll | Vacancy count | Income / Rent Roll | >1 unit variance from SDA assumption |
| Rent roll | Month-to-month lease count | Income / Rent Roll | >3 units month-to-month not modeled — triggers vacancy sensitivity flag |
| Inspection report | Capex items (flagged by DD Agent) | Assumptions / Capex | Any new capex item >$10,000 |
| Lender term sheet | Interest rate | Financing | Any change from SDA assumption |
| Lender term sheet | Loan amount | Financing | Any change from SDA assumption |
| Lender term sheet | Amortization period | Financing | Any change from SDA assumption |

**SDA v3 proposal logic (for prototype MSW mock):**

When the Bridgewater Flats verified T-12 arrives (NOI $498,340 vs. SDA v2 assumption $498,000), the delta is $340 — below the $10,000 absolute minimum trigger. No SDA v3 is triggered on the financial side.

When the rent roll arrives (avg rent $876 vs. SDA assumption $875, 2 vacancies vs. 3 modeled), the rent delta is $1/unit — below the $10 trigger. Vacancy count is 2 vs. 3 — a 1-unit improvement. This is within tolerance.

The HVAC capex finding ($60,000–$80,000 from the inspection report) is a new capex item over $10,000. This triggers a SDA v3 proposal: "Inspection report flagged HVAC capex $60,000–$80,000. Recommend increasing renovation reserve from $250,000 to $325,000 in SDA. Impact: Year-1 cash-on-cash decreases from 4.1% to 3.8%. IRR: 15.2% → 14.9%. Deal still clears 12% hurdle. Approve SDA v3?"

Sponsor accepts the SDA v3 with the capex adjustment. SDA v3 becomes the active version and is the baseline for all subsequent Closing and Asset Management modeling.

---

## 7. Integration hooks

### 7.1 Capital Raise parallel surface

The Capital Raise surface runs in parallel with DD. Three integration points:

1. **DD status visible in Capital Raise tab:** The Capital Raise tab header shows a deal status indicator: "DD: In Progress / Complete." This tells Marcus, when working in the Capital Raise tab, whether DD is on track without switching views.

2. **Sponsor-triggered LP deal update:** When Marcus clicks "Approve DD — proceed to closing," he is prompted: "DD is complete. Would you like to post a deal update to LP Investors in the Investor Portal?" If yes, he is taken to the Capital Raise surface to draft and approve the LP communication via the Capital Raise Agent. The communication is not auto-sent — it requires Sponsor drafting and approval.

3. **Capital call timing dependency:** The LP capital call is typically issued within the final 10 days of DD, timed to arrive in the LP escrow account before the closing date. The DD Agent's blocking items panel shows the capital call status as an informational item (not a DD blocker, but a parallel track Sponsor needs to manage): "Capital call: [N] of [5] LPs have wired funds. Target: Dec 10, 2025."

### 7.2 Closing stage prep

When DD is approved, the following data and documents carry forward to the Closing stage automatically:

1. **Document vault carry-forward:** All documents in the DD vault are available in the Closing stage vault without re-upload. Documents maintain their categories, version history, signed badges, and risk flags. The Sponsor does not need to reorganize documents for closing.

2. **Closing checklist seeded from DD:** The attorney's DD checklist items that carry forward to closing (specifically: seller entity documents, COI, survey) are pre-populated in the closing checklist with their DD status. Any items marked "complete" in DD are imported as "complete" in the Closing checklist. Items marked "open" carry forward as "open" with a note showing their DD origin.

3. **Lender funding conditions:** The lender term sheet and commitment letter contain Berkadia's conditions for funding. These conditions (COI naming Berkadia, survey approval, no material change to property condition) are extracted by the DD Agent and pre-populate the Closing stage's "Lender funding conditions" panel. Sponsor does not re-enter them.

4. **SDA v3 → Closing baseline:** The active SDA version at DD close (v3, with HVAC capex adjustment) becomes the Closing true-up baseline. When the closing attorney prepares the settlement statement, any final variance from SDA v3 assumptions triggers a Closing Prep Agent notification to update the model one final time (SDA v4 — closing actuals).

5. **PSA signed version tagged for closing:** The signed executed PSA (uploaded by David Nkemdirim, marked "Signed" in the vault) is automatically pinned to the Closing stage legal documents category. It cannot be accidentally superseded.

### 7.3 Lender term sheet → Closing tab

The lender term sheet issued during DD (Berkadia, Nov 05) populates the Closing stage with two structured data sets:

1. **Loan terms panel:** Loan amount ($6.5M), interest rate (4.75%), amortization (25 years), term (5 years), lender name (Berkadia / Sarah Okafor), funding date target (Dec 12, 2025).

2. **Lender conditions list:** All conditions identified in the term sheet or commitment letter appear as a structured list in the Closing stage "Lender conditions" panel. Each condition shows: description, status (open / satisfied), and target satisfaction date. Example conditions from Berkadia: "COI naming Berkadia as additional insured," "Survey approved by lender's counsel," "No material change to property condition since appraisal date," "All mechanics liens cleared."

This carry-forward eliminates a common Closing-stage friction: the attorney or Sponsor manually re-typing lender conditions into a closing checklist from a PDF email.

---

## 8. Edge cases and error states

### 8.1 Critical document missing — Phase II Environmental required

**Trigger:** Phase I ESA finds a Recognized Environmental Condition (REC). The Phase I report contains language such as "soil contamination from prior dry cleaning facility on adjacent lot — further study recommended."

**What the DD Agent does:** Automatically scores Environmental category as HIGH. Generates a blocking item: "Phase II Environmental required — Phase I found recognized environmental condition. Phase II must be completed and reviewed before closing. Contact environmental consultant to schedule." The Phase II is not auto-triggered; the Sponsor must engage the environmental consultant.

**Impact on DD timeline:** Phase II typically takes 2–4 weeks. If the Phase I surfaces a REC in Week 1 of DD, Phase II may not be back before the DD deadline. The Sponsor has two options the agent surfaces: (a) request a DD extension from the seller (common in environmental situations), or (b) walk away. The agent does not recommend either — it presents both paths and their implications (extension requires seller consent; walking away forfeits EMD if the contract does not include an environmental contingency).

**Prototype behavior:** For Bridgewater Flats, Phase I found no RECs — this edge case is not triggered in the canonical fixture data. However, the DD checklist template includes "Phase II ESA — conditional" as a row that is greyed out and labeled "Not required — Phase I clear." If Phase I results were changed in the fixture data to include a REC, this row becomes active and blocking.

### 8.2 Lender term sheet contradicts Sponsor underwriting assumptions

**Trigger:** Berkadia issues a term sheet with terms that differ from Marcus's SDA v2 assumptions. Example: SDA v2 modeled $6.5M at 4.75%; Berkadia issues a term sheet at $6.2M at 5.10% (lower loan amount, higher rate due to market movement).

**What the DD Agent does:** Flags a conflict: "Lender term sheet differs from SDA v2 assumptions. Term sheet: $6.2M at 5.10% (vs. SDA: $6.5M at 4.75%). Impact: additional equity required: $300,000. DSCR at 5.10% / stabilized NOI: 1.31x (above 1.20 covenant floor). IRR impact: 15.2% → 13.4%. LP equity multiple: 1.87x → 1.71x. Recommend: (a) accept new terms and update SDA, (b) negotiate with lender for original terms, (c) find supplemental equity source ($300K gap)."

**Sponsor decisions the agent surfaces, not makes:**
- Accept new loan terms (SDA v3 with revised debt assumptions)
- Counter the lender (agent does not draft the response)
- Adjust LP equity raise by $300K (Capital Raise Agent would update the LP commitment tracker)
- Walk away

**UI state:** The lender term sheet upload triggers a conflict flag immediately visible in the center pane and in the Blockers panel: "Lender terms conflict with SDA assumptions — Sponsor decision required." The Financial category score drops to MEDIUM (or HIGH if the delta is large enough to threaten deal viability at the Sponsor's return threshold).

### 8.3 Title exceptions require purchase price adjustment

**Trigger:** The title commitment surfaces a significant title exception — for example, an encroachment (a neighboring building's foundation extends 3 feet onto the subject property), or a recorded but unreleased mortgage from a prior lender.

**What the DD Agent does:** Scores the Title category as HIGH. Creates a blocking item: "Title exception requiring resolution: [description]. Attorney David Nkemdirim has flagged this as not insurable with standard endorsement. Options: (a) Seller provides documentation to remove exception before closing, (b) Purchase price credit in lieu of exception resolution, (c) Sponsor walks away."

**Multi-persona implications:** David Nkemdirim updates his exception review notes in the Title category. Patricia Weston sees her exception list updated with David's legal assessment. Marcus sees the blocking item in the right pane. None of this requires an email thread.

**Purchase price credit scenario:** If the Sponsor negotiates a credit, the attorney drafts a PSA amendment. The amendment is uploaded to the Legal category as "PSA Amendment 1." The DD Agent detects the new document, extracts the credit amount ($50,000 in the example), and proposes an SDA update: "PSA Amendment 1 reduces acquisition price by $50,000. SDA update required: price $10,000,000 → $9,950,000. Impact: LTV recalculates to 65.3% (above 65% threshold — confirm with lender)." Sponsor reviews and approves SDA update.

### 8.4 Multi-persona approval — who has to sign off for DD to close?

For the prototype, only the Sponsor (Marcus Delgado) has the authority to click "Approve DD — proceed to closing." No other persona can advance the deal stage.

However, the system tracks implicit "sign-offs" from each persona through their checklist completion actions:

- **Lender sign-off:** Satisfied when Loan Commitment Letter is uploaded and all lender conditions are marked "satisfied." The DD Agent automatically resolves the lender blocking item when the commitment letter appears in the vault.
- **Attorney sign-off:** David marks his legal checklist items as "complete." His completion of the Legal category items is visible to Marcus in the DD checklist. Marcus cannot click "Approve DD" with any attorney-owned items in "open" status unless he first marks them "Accepted risk" with a note.
- **Title sign-off:** Patricia's upload of the title commitment and resolution of exceptions is tracked. Unresolved exceptions create blocking items in Marcus's view.
- **Broker sign-off:** Ryan's upload of the required seller documents satisfies his checklist items. If Ryan has items outstanding (the HOA payoff letter), the Blockers panel shows them assigned to Broker.

The Sponsor's "Approve DD" click is the single stage-transition gate. It requires that all required checklist items are in "complete" or "accepted risk" status — which implicitly means each persona's contributions have been received. No other persona can block or unblock the stage transition; they can only affect whether Marcus's gate conditions are met.

---

## 9. Validation checklist

These are measurable tasks that a user (or the PM in a prototype walkthrough) must be able to complete. Derived from Master PRD §5 (success criteria) with DD-specific additions.

### Signed LOI findability (from Master PRD)
- Task: "Show me the signed LOI for Bridgewater Flats."
- Target: Under 30 seconds.
- How to measure: Time from opening the deal page to the Sponsor identifying and opening the signed LOI document.
- Note: The signed LOI lives in the LOI stage documents (not DD). The DD vault must have a "Prior stage documents" link or the stage strip must make the LOI stage accessible without leaving the deal page. The "Signed" badge must be visible on the LOI row without opening the document.
- Pass criteria: User identifies the signed LOI in under 30 seconds without assistance.

### Lender self-serve (DD-specific)
- Task: "Sarah Okafor needs to see the T-12 and rent roll for her underwriting. Without calling Marcus or Ryan, find both documents."
- Target: Under 60 seconds in the Lender view.
- How to measure: Time from opening the deal page in Lender view to downloading the T-12.
- Pass criteria: Sarah's view shows the Financial category with both documents accessible; no email or phone call required; download works.

### DD checklist completeness (DD-specific)
- Task: "As Marcus, confirm that all five DD checklist categories (Physical, Environmental, Financial, Legal, Title) have at least one document uploaded and reviewed."
- Target: Visible without any click in the checklist view.
- How to measure: Sponsor opens DD checklist; counts green-checked categories; all five are visible at a glance.
- Pass criteria: All five categories are visible in the checklist panel; at least one document is in "complete" status per category; no scrolling required to see all five.

### "View as Attorney" toggle (DD-specific)
- Task: "Marcus wants to confirm David Nkemdirim's view. Switch to 'View as Attorney' and confirm only Legal and Title categories are visible."
- Target: Under 15 seconds from Sponsor view to Attorney view.
- How to measure: Time from clicking persona switcher to confirming the view content is correct.
- Pass criteria: Clicking "Attorney" in the persona switcher renders only Legal and Title categories in the document list; Physical/Environmental/Financial/Lender categories are either hidden or labeled "Not visible in Attorney view"; the "Viewing as: Attorney" banner is present.

### Blocker identification (DD-specific)
- Task: "Without opening any document or sub-panel, identify all items preventing DD from closing."
- Target: Visible on DD tab open without any click.
- How to measure: Sponsor opens DD tab; blockers are visible in the right pane.
- Pass criteria: All blocking items are visible in the right pane immediately on DD tab open; no click required; each blocker shows its assignee and due date.

### DD readiness for closing (DD-specific)
- Task: "Marcus is ready to advance to closing. Find and click the mechanism to approve DD and move the deal to the Closing stage."
- Target: Under 60 seconds from DD tab open to clicking "Approve DD."
- How to measure: Time from opening DD tab to finding and clicking the "Approve DD" button.
- Pass criteria: The "Approve DD" button is accessible from the DD Agent summary card; if blocking items remain, the button is disabled with a clear explanation; when conditions are met, the button is active and the stage transition is visually confirmed.

---

## 10. Success metrics

### 10.1 DD-stage reframe of the master PRD metrics

The master PRD's primary time-based metric — "OM → SDA-ready underwriting model in under 5 minutes" — applies to the Sourcing stage. For the DD stage, the equivalent metric is:

**"Time from DD open to Sponsor having a complete picture of all blocking items"**
- Baseline (current state): 2–3 days of email back-and-forth to gather status from 4 parties after DD opens.
- Target (prototype): Under 5 minutes after the last document is uploaded — the DD Agent synthesizes all documents and the blocking items panel shows the complete picture.
- How measured: In usability session with syndicator, time from "DD stage is open and all documents are uploaded" to "identify all three blocking items without opening any document." Target: under 60 seconds (not 5 minutes — the 5-minute target applies to the full synthesis, which happens automatically; the user task is just reading the result).

### 10.2 "DD stage complete" definition for the prototype

The DD stage is considered complete (for prototype validation purposes) when:

1. Marcus can navigate the DD tab and identify all three blocking items in the Blockers panel without any prompting from a demo host.
2. Marcus can switch to "View as Lender" and confirm the lender package is complete (T-12, rent roll, term sheet, commitment letter visible).
3. Marcus can switch to "View as Attorney" and confirm only Legal and Title categories are visible.
4. The DD Agent summary card renders with all six category scores and the three blocking items correctly displayed.
5. The "Approve DD — proceed to closing" button is present in the DD Agent summary card and transitions correctly to the Closing stage when clicked (with all blockers resolved in the fixture data).

### 10.3 External validator metrics

From the master PRD §5: "Validation interview scheduled — Eric Nelson or Shane Brooks (Wild Oak Capital) has seen DD stage (P10 Stage 1) and provided written feedback before declaring prototype done."

For the DD stage specifically, the validator session should answer:
1. "Does this match how you actually experience DD coordination today?" (qualitative — recognize the pain)
2. "Would you self-serve the lender package view, or would you still email your lender separately?" (tests lender access control value proposition)
3. "What is the most important thing missing from this view?" (open-ended — surfaces blind spots)
4. "Can you find what is blocking?" (timed task — target: under 30 seconds)

---

## 11. Scope: explicitly out of scope for DD stage

This section exists as a forcing function. If any of the following is requested during P10 Stage 1 build, it requires a scope-change decision — not an ad hoc build.

- **Real document parsing or OCR.** All document content is MSW-mocked. The DD Agent's one-sentence summaries and risk flags are fixture data, not live AI output. The AI agent scaffold is specced in the agent catalog; it is not built in P10.
- **Real lender access sessions.** Sarah Okafor's view is a Sponsor "View as Lender" preview, not a real lender session with separate auth.
- **Real attorney access sessions.** Same as lender — David Nkemdirim's view is a Sponsor "View as Attorney" preview.
- **Real title access sessions.** Patricia Weston's view is a Sponsor "View as Title" preview.
- **Real document upload.** The upload button triggers an MSW-intercepted file upload; the document appears in the vault using fixture metadata, not the actual uploaded file content.
- **DocuSign or e-signature integration.** The "Signed" badge is applied via fixture data, not a real signature event.
- **Email or SMS notifications.** In-app notifications are MSW-simulated. No real email is sent when a document is uploaded.
- **Real-time multi-party collaboration.** There is no WebSocket or real-time sync. The DD vault is a single-session view; fixture data is pre-loaded to represent the "current state" of the deal at a specific point in time (Nov 10, 2025 — 11 days into DD).
- **Appraisal ordering or escrow instructions.** The appraisal appears as a fixture document; no integration with appraisal management platforms.
- **Phase II Environmental workflow.** Phase I is Clear for Bridgewater Flats. The Phase II conditional workflow is documented in §8.1 for engineering awareness but is not built in P10 Stage 1.
- **SDA v3 real-time recalculation.** The SDA v3 proposal (triggered by HVAC capex finding) is shown as a fixture diff — not a live spreadsheet recalculation.
- **Cross-deal analytics.** No cross-pipeline views, no benchmarking against other deals in the same market. Single deal only.

---

## 12. Open questions

| Question | Who resolves | Needed before |
|---|---|---|
| Should the Attorney and Title personas be able to upload documents directly to the vault in P10, or only the Sponsor uploads on their behalf? Allowing direct upload requires separate auth sessions (out of scope); Sponsor-proxy upload requires a "upload on behalf of" UX pattern | PM + Architect | P10 Stage 1 build start |
| The "View as" persona switcher is described as read-only. Should the Sponsor be able to see the persona-filtered blocking items (right pane) in the persona preview, or should the right pane always show the Sponsor's full blocking items list regardless of persona preview mode? | PM + Designer | P10 mockup review |
| The appraisal is listed as a required document (lender needs it for commitment). Should the appraisal appear in the "Financial" category (because it is a financial document) or in the "Lender Package" category (because it was ordered by the lender)? The distinction affects which persona sees it by default. Per current spec, the appraisal is in Lender Package — but Sponsor and Attorney may also need it | PM + Designer | P10 Stage 1 mockup |
| The DD Agent summary card proposes three action buttons: "Approve DD," "Extend DD period," "Walk away." "Walk away" would trigger a deal status change to "Dead." Should this be a one-click action or require a confirmation modal with a reason field? If reason field is required, what are the reason options (Environmental finding / Financing / Title / Price / Other)? | PM | P10 Stage 1 build |
| The Capital Raise surface shows "72% capital raised" in the deal header at DD stage. If the capital raise is 100% committed before DD is approved, does the header change to "Fully raised"? Or does it remain a percentage? The all-raised state is a different status than an in-progress raise. | PM + Designer | P10 deal chrome build |
| When the DD Agent fires the "80% completion alert," does it use the DD deadline date from the PSA (2025-11-21) or a Sponsor-set internal target date? Some Sponsors run ahead of the contractual DD deadline to leave buffer. The system should respect both dates. | PM + Architect | P10 Stage 1 build |
| When an appraisal value conflicts with the purchase price ($9.8M appraised vs. $10M contract price), should the Lender's view of the DD summary surface the conflict flag — or only the Sponsor view? Exposing the conflict to the Lender before the Sponsor has decided how to handle it could create awkward lender/sponsor dynamics. Current spec (§5.2 schema) shows this flag in the full output; the per-persona filtering of the summary card needs explicit spec for the Lender section. | PM + Designer | P10 Stage 1 build |

---

## Sources

- Master PRD: `product/PRDs/vertical-slice-prototype-prd.md`
- DD stage brief: `product/PRDs/dd/brief.md`
- Magic moment spec: `product/strategy/magic-moment.md`
- AI agent catalog: `product/strategy/ai-agent-catalog.md` §Agent 2 (DD Agent)
- Canonical deal (Bridgewater Flats): `product/strategy/canonical-deal.md`
- Personas: `docs/domain/personas.md`
- Deal lifecycle: `docs/domain/deal-lifecycle.md`
- SDA anatomy: `product/strategy/sda-v28-anatomy.md`
- DD stage mockup (design system tokens, three-pane layout, component specs): `design/mockups/dd-stage.html`
- Engineering RFC (data model, role-gating predicates): `engineering/rfcs/data-model-rfc.md`
