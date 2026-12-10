# AI Agent Catalog

**Product area:** Real estate deal ecosystem — multi-persona deal hub
**Version:** 1.0
**Date:** 2026-05-25
**Author:** product-manager agent
**Status:** Canonical — do not invent new agents without updating this file

---

## Purpose

This catalog defines the named AI teammates embedded in the deal hub. These agents are the primary product differentiation: they eliminate the manual busywork that today consumes Sponsors and supporting personas across sourcing, underwriting, due diligence, capital raise, closing, and asset management.

Each agent has a narrow, well-defined job. No agent makes material decisions autonomously. Every consequential action requires explicit Sponsor approval before execution. The catalog specifies, for each agent: what it consumes, what it produces, where it decides autonomously, and where it stops and waits for a human.

**Build priority signal:** The Underwriter Agent ships first. It unlocks the sourcing-to-underwriting workflow, is the highest-friction pain point (manual OM re-entry into SDA), and is a prerequisite for demonstrating value to Sponsors in any prototype demo. The DD Agent ships second (supports the magic-moment screen). Capital Raise Agent and LP Relations Agent ship third and fourth.

**Cross-references:**
- Canonical deal: `product/strategy/canonical-deal.md`
- Personas: `docs/domain/personas.md`
- Deal lifecycle and stage definitions: `docs/domain/deal-lifecycle.md`
- SDA anatomy (Underwriter Agent schema target): `product/strategy/sda-v28-anatomy.md`
- Magic moment screen: `product/strategy/magic-moment.md`
- Feature index: `feature-index.yaml`

---

## Cross-cutting principles

These principles apply to all four agents without exception. A future engineer building any agent scaffold must treat these as non-negotiable constraints.

**Transparency.** Every agent output shows: the data source it used, the confidence level of each extracted or inferred value, and an explicit list of what it does not know or could not verify. No silent assumptions.

**Graceful degradation.** When an agent cannot reach high confidence on a value (poor OCR, ambiguous document, conflicting sources), it surfaces the uncertainty with its raw evidence and asks the Sponsor or relevant persona for input. It does not guess and proceed.

**Sponsor support, not replacement.** Agents automate data extraction, synthesis, and document generation — the busywork. The Sponsor makes every material decision: which assumptions to use, whether to proceed, which LPs to contact, when to distribute capital.

**Consent checkpoints.** Any action that sends a document, issues a notice, transfers capital, or communicates with an external party (LP, lender, attorney) requires explicit Sponsor approval. No agent sends anything without an approval gate.

**Audit trail.** Every agent action is logged: timestamp, inputs consumed, outputs produced, approver name and timestamp. This log is readable by the Sponsor from the deal page and is permanent for the lifetime of the deal record.

---

## Agent 1: Underwriter Agent

### Overview

| Field | Value |
|---|---|
| Name | Underwriter Agent |
| Stages active | Sourcing, LOI, DD, Closing (continuous; available at any stage where the SDA is open) |
| Primary user | Sponsor / GP |
| Secondary users | None at output stage; Lender reads SDA outputs indirectly via the deal summary |
| Build priority | P1 — ship first |

### JTBD

Normalize a broker's offering memorandum into an SDA-ready underwriting model, eliminating manual data entry and flagging gaps and conflicts before the Sponsor commits time to a deal.

### Inputs

| Input | Source | Format | Required / Optional |
|---|---|---|---|
| Broker OM | Sponsor uploads or email-imports | PDF (1–10 pages; Marcus & Millichap standard, abbreviated flyer, or raw multi-file dump — all three Bridgewater input samples must be handled) | Required to begin extraction |
| Rent roll | Embedded in OM or uploaded separately | PDF table, plain-text tab-separated, Excel | Required for income model |
| Market rent comparables | CoStar export or Sponsor-provided comp sheet | PDF table or .docx | Optional; agent notes "market rents not provided" if absent |
| Lender term sheet | Uploaded by Sponsor after lender engagement | PDF | Optional; agent prompts "financing not yet entered — add lender terms to complete DSCR" |
| Sponsor's underwriting assumptions | Sponsor inputs via UI toggles | Structured fields (exit cap, rent growth, expense ratio, hold period, LTV, interest rate, preferred return, promote) | Required; agent uses documented SDA defaults until Sponsor sets them |

### Outputs

| Output | Format | Who sees it |
|---|---|---|
| Normalized SDA model | Structured deal record: property data, income, expenses, financing, assumptions — mapped to SDA v2.8 tab structure | Sponsor; read-only financial summary visible to Lender via deal sharing |
| Extraction confidence scores | Per-field indicator: High (OCR succeeded, single source), Medium (derived or inferred), Low (conflicting sources or poor quality) | Sponsor |
| Data gap flags | Ordered list of missing fields blocking a complete underwriting (e.g., "T-12 not found in OM — DSCR cannot be calculated") | Sponsor |
| Pro forma summary | Key metrics: as-is Cap Rate, stabilized Cap Rate, Year-1 Cash-on-Cash, 5-year Leveraged IRR, LP Equity Multiple, DSCR | Sponsor; shareable as deal summary snapshot to LPs |
| OM-vs-underwriter delta | Side-by-side: broker's stated CAP rate vs. Sponsor's underwritten CAP rate; delta flagged if greater than 50 bps | Sponsor |

### Decision boundaries

| Decision | Agent or Human |
|---|---|
| Extract property attributes (address, units, year built, property type) from OM | Agent — autonomous |
| Parse rent roll from standard PDF table or tab-separated text | Agent — autonomous if OCR confidence is High |
| Apply SDA default assumptions (exit cap = entry cap + 50 bps, rent growth 3%, vacancy 7%, LTV 70%) | Agent — autonomous, with each default labeled as "default" until Sponsor overrides |
| Normalize expense line items to SDA taxonomy (management fee, taxes, insurance, reserves, maintenance) | Agent — autonomous for labeled line items; flags unlabeled rows for Sponsor assignment |
| Compute derived metrics (GPR, economic vacancy, NOI, cap rate, DSCR, IRR, equity multiple) | Agent — autonomous calculation from entered inputs |
| Choose expense assumptions where T-12 is absent | Sponsor decides — agent surfaces industry range ($200–$400/unit reserves, 6–10% management fee, 35–55% expense ratio) but does not select |
| Set exit cap rate | Sponsor decides — agent proposes default (entry cap + 50 bps) with rationale; Sponsor overrides |
| Set rent growth rate | Sponsor decides — agent proposes 3% with note "typical stabilized market; increase for value-add lease-up" |
| Decide pass/no-pass on return thresholds | Sponsor decides — agent presents metrics; no autonomous pass/fail judgment |
| Reconcile conflicting price or NOI signals across documents | Sponsor decides — agent surfaces both values with source attribution |

### Human review checkpoints

**Checkpoint 1 — Post-extraction review.**
Trigger: Agent completes initial extraction from OM.
Sponsor sees: Extracted field table with confidence scores. Data gap list. Any conflicts flagged.
Required action: Sponsor reviews, corrects any incorrect values, fills manual gaps, and clicks "Confirm inputs" before the SDA model is committed to the deal record.
Cannot skip: Yes — model does not populate until Sponsor confirms extraction output.

**Checkpoint 2 — Assumption review.**
Trigger: Sponsor has confirmed inputs; agent has applied default assumptions and calculated the pro forma.
Sponsor sees: Full SDA summary with defaults labeled. Key metrics (IRR, equity multiple, DSCR, cap rate, OM delta).
Required action: Sponsor reviews assumptions, adjusts any that do not match their criteria, and clicks "Lock model" to save SDA version.
Cannot skip: No — Sponsor may proceed with defaults, but agent surfaces a warning: "You are using default assumptions. Review before sharing."

**Checkpoint 3 — Closing true-up.**
Trigger: Final loan terms confirmed at closing (rate, LTV, amortization may differ from term sheet).
Sponsor sees: Diff between term-sheet assumptions and actual loan terms; recalculated DSCR and IRR.
Required action: Sponsor approves the true-up to commit the closing-version SDA as the Asset Management baseline.

### Failure modes

| Failure | Agent behavior |
|---|---|
| Low OCR confidence (handwritten numbers, poor scan quality — e.g., Bridgewater Sample 3 phone photo) | Surface raw image region + extracted text side-by-side; mark field as Low confidence; prompt "Please review and enter manually" |
| Conflicting income data (T-12 shows $498K NOI; OM executive summary states $550K NOI) | Flag both numbers with source attribution: "T-12 (Attachment 1): $498,340. OM executive summary: $550,000. Difference: $51,660. Which should the model use?" Sponsor chooses |
| Property name mismatch across documents (Bridgewater Crossing Apartments vs. Bridge at SW OKC) | Flag: "Two property names found across uploaded files. Confirm these refer to the same property before proceeding." |
| Missing critical field (no debt terms uploaded) | Surface as a blocking gap: "Financing not entered — DSCR cannot be calculated. Ask lender for term sheet or enter manually." Agent does not estimate a rate |
| OM format not recognized (unusual layout, foreign-language OM, image-only scan) | "Document format not recognized. Extraction confidence: Low across all fields. Recommend manual entry." Agent does not fail silently |

### Example: Bridgewater Flats walkthrough

Ryan Castellano (Marcus & Millichap) emails the Bridgewater Flats OM — a 2-page polished PDF with T-12 attachment and detailed rent roll (Sample 1). Sponsor Marcus Delgado uploads the PDF to the deal hub and clicks "Run Underwriter Agent."

**Extraction phase (30 seconds):** Agent OCRs the OM. Extracts: 60 units, year built 1994, address 4820 Bridgewater Crossing Blvd, asking price $10,000,000, current average rent $875/unit, stated as-is cap rate 5.00%, T-12 NOI $498,340 (from attachment), rent roll 60 rows (unit mix: 30 × 1BR, 24 × 2BR, 6 × 2BR with den). Confidence: High on all fields from T-12 attachment; Medium on stated NOI from executive summary ("executive summary states $500K; T-12 shows $498,340 — using T-12 as authoritative; flagging $1,660 difference").

**Checkpoint 1:** Marcus sees the extracted field table. He confirms all values are correct. He enters the lender term sheet from Sarah Okafor (Berkadia): $6,500,000 at 4.75%, 25-year amortization, 5-year term.

**Assumption review (Checkpoint 2):** Agent applies defaults — exit cap 4.50% (entry cap 5.00% − 50 bps per default logic), rent growth 3%, expense growth 2.5%, vacancy 7%, hold period 5 years. Calculates: stabilized NOI $608,000 (Year 3), Year-5 NOI $607,500, exit price $13,500,000 at 4.50% cap, DSCR (stabilized) 1.38x, leveraged IRR 15.2%, LP equity multiple 1.87x, Year-1 cash-on-cash 4.1%. OM-vs-underwriter CAP delta: 0 bps (broker's stated 5.00% matches underwritten 5.00% — flagged as "aligned, no delta").

Marcus reviews. He wants to be conservative. He adjusts exit cap to 4.75% (entry cap + 75 bps instead of 50 bps). Agent re-runs: exit price $12,789,474, leveraged IRR 13.1%, LP equity multiple 1.72x. Marcus notes the deal still clears his 12% IRR hurdle. He clicks "Lock model" — this commits SDA v1 (Sourcing) to the deal record with timestamp and his name.

**Output:** SDA v1 is now the canonical underwriting baseline. Marcus can share the deal summary (not the full SDA) with LP Investors via the Capital Raise surface with one click.

---

## Agent 2: DD Agent

### Overview

| Field | Value |
|---|---|
| Name | DD Agent |
| Stages active | DD (primary); available at Closing for cross-reference |
| Primary user | Sponsor / GP |
| Secondary users | Lender (sees DSCR/covenant section of DD summary), Attorney (sees legal/title section), Broker (sees deal status only) |
| Build priority | P2 — ship second; supports the magic-moment screen |

### JTBD

Coordinate and synthesize DD findings from multiple personas and document categories into a single executive summary with risk scoring — so the Sponsor sees one clear picture instead of 12 disconnected reports.

### Inputs

| Input | Source | Format | Required / Optional |
|---|---|---|---|
| Inspection reports (structural, roof, mechanical, pest) | Uploaded by Sponsor or inspector directly | PDF | Required for property condition scoring |
| Environmental Phase I (and Phase II if triggered) | Uploaded by environmental consultant | PDF | Required for environmental scoring |
| Appraisal | Uploaded by Lender or Sponsor | PDF | Required for financial verification |
| Lender findings (underwriting summary, conditions list) | Lender uploads to their section of the DD vault | PDF or structured form | Required for lender-condition scoring |
| Attorney findings (title exceptions, legal issues, PSA redlines) | Attorney uploads or annotates | PDF or document annotation | Required for legal scoring |
| Current financials (T-12, rent roll, lease abstracts) | Already in deal vault from sourcing/OM; updated versions uploaded during DD | PDF, Excel | Required for financial verification |
| Sponsor's SDA assumptions (from Underwriter Agent SDA v1 or later) | Read from deal record automatically | Structured data | Required for financial delta comparison |

### Outputs

| Output | Format | Who sees it |
|---|---|---|
| DD executive summary | One-page structured summary: property condition, financial verification, legal status, lender satisfaction, risk flags | Sponsor (full); Lender (financial/covenant section); Attorney (legal section); Broker (status only: "DD in progress / complete") |
| Risk scoring by category | Green / Yellow / Red per category (condition, environmental, financial, legal, lender) | Sponsor; persona-filtered views for Lender and Attorney |
| Blocking items panel | Ordered list: items that must be resolved before closing; assignee; deadline; status | Sponsor (full list); each persona sees their own blocking items |
| Recommended next steps | "Phase II Environmental recommended before proceeding — flag from Phase I report section 4.3." "Request $60–80K seller credit for HVAC replacement." | Sponsor |
| Multi-persona feed | Notification sent to each persona when a new document is uploaded that affects their section | Lender, Attorney, Broker, Title (via in-app notification; no document content exposed unless persona has access to that doc category) |

### Decision boundaries

| Decision | Agent or Human |
|---|---|
| Extract findings from standard inspection and environmental report formats | Agent — autonomous |
| Score risk level (Green / Yellow / Red) per category based on industry norms (e.g., Phase I with no recognized environmental conditions = Green) | Agent — autonomous with rationale shown |
| Flag any Red-level finding for immediate Sponsor attention | Agent — autonomous alert |
| Re-score a category when a new document is uploaded and processed | Agent — autonomous |
| Recommend next steps when a gap is detected (missing report, open lender condition) | Agent — autonomous recommendation; labeled as recommendation, not instruction |
| Decide whether to accept a risk finding (e.g., HVAC replacement cost) | Sponsor decides |
| Decide to request seller credit, walk away, or accept as-is | Sponsor decides |
| Determine whether a Phase I flag requires Phase II | Sponsor decides in consultation with environmental consultant — agent surfaces the flag and industry norm; does not auto-trigger Phase II |
| Confirm DD is complete and deal is ready for closing | Sponsor decides — agent provides a completeness checklist but cannot mark DD closed |

### Human review checkpoints

**Checkpoint 1 — Per-report notification.**
Trigger: Any new DD document is uploaded and processed by the agent.
Sponsor sees: In-app notification "New [document type] processed. See DD summary for findings." Agent surfaces only the delta from the prior summary (what changed).
Required action: Sponsor reviews; no approval gate — informational checkpoint. If the finding is Red, an explicit acknowledgment prompt appears ("Confirm you have reviewed this finding before proceeding").

**Checkpoint 2 — 80% DD completion alert.**
Trigger: Agent detects that 80% of expected DD categories have at least one uploaded document, and the DD deadline is within 7 days.
Sponsor sees: "DD approaching deadline on [date]. Unresolved items: [list with assignee and days remaining]. Recommend [action per item]."
Required action: Sponsor reviews; acts on unresolved items or flags them as "accepted risk" with a note.

**Checkpoint 3 — DD completion gate.**
Trigger: Sponsor manually triggers "Review DD for closing readiness."
Sponsor sees: Full DD executive summary. Overall risk level (Green / Yellow / Red). All blocking items with current status. Completeness checklist (all required categories covered: condition, environmental, financial, legal, lender, title).
Required action: Sponsor must explicitly click "Approve DD — proceed to closing" or "Extend DD period" or "Walk away." Agent cannot move the deal to Closing stage without Sponsor approval.

### Failure modes

| Failure | Agent behavior |
|---|---|
| Conflicting valuations (appraisal $9.8M vs. lender's stated max loan basis $9.5M) | Surface both with source attribution and a flag: "Appraisal and lender basis conflict by $300K. This may affect LTV and required equity. Recommend Sponsor discuss with Sarah Okafor (Berkadia) before proceeding." |
| Ambiguous environmental finding (Phase I with minor observation that "may" indicate further study) | Do not auto-escalate to Red. Surface the exact language from the Phase I report, note industry norm: "Minor observations typically do not require Phase II unless lender requires it. Recommend confirming with lender." Sponsor decides. |
| Missing required category (no pest report, but structural inspection noted possible evidence of wood-boring insects) | Surface as Yellow risk on the condition score and a blocking item: "Pest inspection not uploaded. Structural inspection noted possible wood-boring insect evidence in garage framing. Pest inspection recommended before closing." |
| Report in non-standard format (handwritten site notes, voice memo transcript) | Process what is parseable; mark unparsed sections as Low confidence with raw text shown; prompt "These sections could not be automatically categorized — review and tag manually." |
| Lender conditions list uploaded as a scanned image with poor quality | Flag: "Lender conditions document could not be parsed (image quality too low). Please upload a text-based PDF or re-scan. Lender conditions section is currently incomplete." |

### Example: Bridgewater Flats walkthrough

DD period opens 2025-10-22. Over the following 30 days, reports arrive in batches.

**Week 1 — Inspection reports uploaded.**
Roof inspection uploaded (Good — no deficiencies noted). Structural inspection uploaded (Clean). Mechanical/HVAC inspection uploaded: "Building has 15-year-old HVAC units across all 4 wings. Estimated remaining useful life: 5 years. Estimated replacement cost: $60,000–$80,000."
DD Agent processes all three. Summary update: "Property condition: Yellow. Rationale: HVAC units approaching end of useful life; $60–80K replacement capex expected by Year 3. All other systems: Green. Recommend requesting seller credit or adjusting capex reserve in SDA."
Blocking items panel: "HVAC capex timing — recommend Sponsor decision: accept as-is, request seller credit, or adjust renovation reserve."

**Week 2 — Environmental and title.**
Phase I Environmental arrives: No recognized environmental conditions identified. Green.
Title commitment arrives from Patricia Weston (First American). Agent reads: One title exception (a recorded easement along the west boundary for a utility corridor). Attorney David Nkemdirim flags in his section: "Easement is utility-only and does not impair use. Recommend Sponsor insure over with standard endorsement." Agent scores legal: Green.

**80% alert fires (Day 23 of 30-day DD period).**
Agent: "DD approaching deadline (2025-11-21, 7 days remaining). Unresolved items: (1) Appraisal not yet uploaded — required for lender commitment. (2) Pest inspection not yet uploaded. (3) Lender conditions list from Berkadia shows 2 open items (COI not confirmed, survey approval pending). Recommended actions: [each item with suggested contact]."

**Appraisal arrives (Day 26).** Appraised value: $9,800,000. Loan basis (65% LTV at appraised value): $6,370,000 vs. lender's committed amount $6,500,000 (based on purchase price). Agent flags: "Appraisal value ($9.8M) is below purchase price ($10M). At 65% LTV on appraisal, max loan = $6,370,000 — $130,000 below committed amount. Confirm with Sarah Okafor (Berkadia) whether lender will fund at contract price or appraisal LTV." Sponsor calls Berkadia; Berkadia confirms they will fund at the greater of appraised value or purchase price per their agency program guidelines. Blocking item resolved.

**Checkpoint 3 — DD completion gate.**
All reports uploaded and processed. DD Agent presents: "Overall risk level: Yellow (HVAC capex timing). Environmental: Green. Legal: Green. Financial: Green (T-12 verified within 2% of OM stated NOI). Lender: Green (all conditions satisfied). Blocking items remaining: 1 (Pest inspection). Sponsor has acknowledged HVAC risk and elected to adjust renovation reserve by $75K in SDA rather than request seller credit."
Marcus clicks "Approve DD — proceed to closing." The deal stage advances to Closing. The HVAC capex note is carried forward as a Yellow flag visible in Asset Management.

---

## Agent 3: Capital Raise Agent

### Overview

| Field | Value |
|---|---|
| Name | Capital Raise Agent |
| Stages active | LOI, DD, Closing (capital raise surface is active across these three stages; pre-LOI outreach is possible but less common) |
| Primary user | Sponsor / GP |
| Secondary users | LP Investor (receives outputs: offering package, capital call notices, subscription docs) |
| Build priority | P3 — ship third |

### JTBD

Manage LP outreach tracking, commitment status, and capital call execution — so the Sponsor has a live fundraising dashboard instead of a spreadsheet, and LPs receive a professional subscription experience.

### Inputs

| Input | Source | Format | Required / Optional |
|---|---|---|---|
| Deal summary and pro forma (from SDA) | Read from deal record automatically | Structured data | Required |
| Offering memorandum (LP-facing OM; distinct from broker OM) | Sponsor uploads or generates from deal record | PDF | Required before any LP outreach |
| LP roster (names, contact info, prior relationship, target check size) | Sponsor enters or imports | Structured list | Required |
| Committed LP records (who has said yes, check amounts) | Updated by Sponsor as commitments come in; agent tracks | Structured updates | Required |
| Capital call schedule (when cash is needed and for what purpose) | Sponsor defines | Date + amount pairs | Required before capital call generation |
| Distribution schedule (when and how LPs receive returns) | Sponsor defines | Date + amount pairs | Required for post-close distributions |
| Subscription agreement template | Sponsor or attorney uploads | Legal template (PDF or DocuSign template) | Required before subscription flow opens |

### Outputs

| Output | Format | Who sees it |
|---|---|---|
| Commitment tracker | Live dashboard: total raised vs. target ($2.5M for Bridgewater), % funded, per-LP status (not contacted / soft circle / committed / subscription signed / funded) | Sponsor |
| Outreach recommendations | "Next to contact: Harrington Ventures LLC — $500K target check; received similar OKC deal in 2024; not yet contacted this round." | Sponsor |
| Offering package | Compiled PDF: deal summary, pro forma, PPM, subscription agreement, capital call timeline | LP Investor (via Investor Portal) |
| Version management log | Tracks which LP received which version of the offering document; flags if terms changed since an LP received v1 | Sponsor |
| Capital call notice | Generated document: amount due, wire instructions, deadline, legal disclosure | LP Investor — sent via Investor Portal after Sponsor approval |
| Distribution notice | Generated document: distribution amount, timing, per-LP calculation, method of payment | LP Investor — sent via Investor Portal after Sponsor approval |
| Investor Portal access provisioning | Auto-generated LP login for each committed LP | LP Investor |
| LP communication feed | Sponsor posts updates visible to all LPs in the portal | LP Investor |

### Decision boundaries

| Decision | Agent or Human |
|---|---|
| Track LP commitment status changes (update from soft to hard-commit when subscription is signed) | Agent — autonomous, triggered by document event |
| Remind Sponsor of fundraising deadlines (capital call due date, offering expiration) | Agent — autonomous reminders |
| Generate capital call and distribution documents from approved templates | Agent — autonomous document generation |
| Send capital call notice or distribution notice to LPs | Requires Sponsor approval before send — agent generates the document and presents it for review; does not send autonomously |
| Recommend next LP to contact based on check size match and prior relationship | Agent — autonomous recommendation; Sponsor decides whether to act |
| Determine LP roster composition (who to invite) | Sponsor decides |
| Set offering terms (preferred return, promote, minimum check size) | Sponsor decides; agent does not modify offering terms |
| Adjust capital call amount or distribution per LP | Sponsor decides; agent calculates but does not set |
| Resolve LP allocation conflict (total commitments exceed target) | Sponsor decides on scaling factor; agent presents the math (who gets cut by how much) |
| Send any communication to an LP | Requires Sponsor approval before send — no autonomous external communication |

### Human review checkpoints

**Checkpoint 1 — Capital target progress alert.**
Trigger: Agent detects fundraising is below 50% of target with less than 30 days to closing.
Sponsor sees: "Capital raise at [X]% of $2.5M target with [N] days to close. To close on time, [Y] additional LPs need to commit by [date]. Recommended next contacts: [list with target check sizes]."
Required action: Sponsor reviews and decides which LPs to contact.

**Checkpoint 2 — Offering terms change gate.**
Trigger: Sponsor edits any offering term (preferred return, promote, minimum check size) after any LP has already received the offering document.
Sponsor sees: "Offering terms changed. [N] LP(s) received the prior version. You must re-send the updated offering to these LPs and collect their re-consent before their subscription is valid. Confirm you understand before proceeding."
Required action: Explicit confirmation required. Agent flags which LPs need re-consent.

**Checkpoint 3 — Pre-capital-call approval.**
Trigger: Sponsor requests capital call generation.
Sponsor sees: Capital call document draft — amount, per-LP allocation, wire instructions, deadline, legal disclosures. Reviewer: attorney should review the capital call notice before first issuance.
Required action: Sponsor (and optionally attorney) approves. Agent sends only after approval is logged with timestamp.

**Checkpoint 4 — Distribution approval.**
Trigger: Distribution event (Sponsor has cash available to return to LPs).
Sponsor sees: Per-LP distribution amounts, total amount, calculation basis (pro rata share, after preferred return, after promote). Wire confirmation timing.
Required action: Sponsor approves distribution amount and per-LP allocations before agent generates distribution notices.

### Failure modes

| Failure | Agent behavior |
|---|---|
| LP allocation conflict (total commitments exceed $2.5M target, e.g., if Harrington commits after target is already full) | Surface immediately: "Total commitments now $2.65M vs. $2.5M target. Options: (1) Accept all and adjust equity raise ($150K over target requires lender notification). (2) Reduce one LP's allocation — suggest reducing [smallest new commitment] by $150K. (3) Decline Harrington's excess commitment." Sponsor decides. |
| LP communication preference unclear (email bounced; no response after two attempts) | Surface to Sponsor: "Email to Harrington Ventures LLC bounced. No subscription received after 14 days. Recommend follow-up: [last known phone number from LP record]. No automated retry." |
| Subscription received but K-1 tax information incomplete (EIN or SSN missing from subscription agreement) | Flag as blocking: "Harrington subscription received but missing EIN for K-1 generation. Request EIN before marking commitment as complete." |
| Capital target reached but close date is 60 days away (potential LP dropout risk) | Surface alert: "Target capital of $2.5M is fully committed. Note: [N] subscriptions are soft-commit only (subscription not yet signed). Risk of capital shortfall if any LP drops before close. Recommend confirming subscription signatures from all soft-commit LPs." |
| Offering document version mismatch detected | Surface: "LP [name] received v1 of the offering on [date]. Current version is v2 (updated [date]). Under 506(b) rules, this LP should receive v2 and confirm their commitment applies to updated terms before their subscription is finalized." |

### Example: Bridgewater Flats walkthrough

LOI accepted 2025-10-10. Marcus begins capital raise.

**LP roster entered:** Sunrise Capital Partners ($800K target), Chen Family Office ($750K target), Harrington Ventures LLC ($500K target), Patel & Mehta Investments ($300K target), Ridgemont Capital LLC ($150K target). Total target: $2,500,000.

**Agent recommendation:** "Recommended contact order: (1) Sunrise Capital Partners — repeat LP, 3 prior deals; highest probability of fast commitment. (2) Chen Family Office — introduced via Ryan Castellano referral; send offering first. (3) Harrington Ventures — doctor group pooled check; note: they prefer a single K-1 to the entity Harrington Ventures LLC. (4) Patel & Mehta. (5) Ridgemont Capital — first-time multifamily LP; plan to schedule a call before sending docs."

**Offering sent (after Sponsor approval):** Marcus approves offering package for Sunrise and Chen. Agent generates packages (v1), logs timestamp, records which LP received which version.

**Commitments arrive:**
- Sunrise: $800K hard-commit (subscription signed 2025-10-20). Agent updates tracker: 32% raised.
- Chen: $750K soft-circle (verbal commitment; subscription pending). Agent updates tracker: "Chen — soft circle; subscription not yet received."
- Harrington: Marcus approves offer send. Harrington signs subscription on 2025-11-01; $500K hard-commit. Tracker: 52% committed (hard) / 82% including Chen soft.

**80% committed — Checkpoint 1 fires:** "Capital raise at 82% ($2.05M of $2.5M). $450K remaining. Patel & Mehta and Ridgemont not yet committed. Recommended next step: confirm Chen subscription signed; follow up with Patel & Mehta and Ridgemont. Close target: 2025-12-12 (41 days)."

**Patel & Mehta commit $300K.** Ridgemont commits $150K. Total: $2,500,000. All subscriptions received and signed by 2025-11-20.

**Pre-closing capital call (Checkpoint 3):** Marcus requests capital call generation. Agent generates: "$2,500,000 total LP equity due by 2025-12-10 (2 days before close). Per-LP breakdown: Sunrise $800K, Chen $750K, Harrington $500K, Patel & Mehta $300K, Ridgemont $150K. Wire instructions: First American Title escrow account [account number]. Deadline: 2025-12-10." Marcus reviews, approves. Agent sends to all five LPs via Investor Portal. All five LPs see the capital call notice in their portal dashboard.

---

## Agent 4: LP Relations Agent

### Overview

| Field | Value |
|---|---|
| Name | LP Relations Agent |
| Stages active | Asset Management, Exit (primary); Closing (LP portal goes live at close) |
| Primary user | Sponsor / GP (admin); LP Investor (read-only recipient) |
| Secondary users | None — this agent operates on the Capital Raise surface and Investor Portal only; Broker, Lender, Attorney, Title have no access or visibility |
| Build priority | P4 — ship fourth |

### JTBD

Keep LP Investors informed and satisfied post-close through automated monthly reports, distribution notices, and tax document delivery — so the Sponsor's LP relationships run on autopilot between major events.

### Inputs

| Input | Source | Format | Required / Optional |
|---|---|---|---|
| Monthly financials (NOI, line-item expenses, occupancy, collections) | Property management system (Yardi / AppFolio — MSW-mocked in prototype) or Sponsor manual upload | Structured export or PDF | Required for monthly report generation |
| Distribution schedule and available cash amounts | Sponsor defines; updated as cash flows are known | Sponsor input | Required before distribution notice generation |
| Tax documents (K-1 preparation data) | CPA or tax software export; final closing numbers from settlement statement | PDF or structured data | Required for K-1 delivery |
| LP questions and support requests | LP submits via Investor Portal messaging | Free text | Agent triages; Sponsor responds |
| Market conditions and refi/exit signals | Sponsor inputs manually; agent does not pull live market data in prototype | Sponsor note | Optional |

### Outputs

| Output | Format | Who sees it |
|---|---|---|
| Monthly investor report | Structured summary: NOI, expense line items, occupancy, variance vs. SDA budget, any notable events (capex spend, lease-up progress, market note). Narrative summary paragraph auto-generated. | Sponsor (review before send); LP Investors (after Sponsor approval) via Investor Portal |
| Quarterly performance dashboard | Visual: NOI trend, occupancy trend, cumulative distributions, remaining hold period | LP Investor (Investor Portal; read-only) |
| Distribution notice | Per-LP amount, total distribution, method, timing | LP Investor (via Investor Portal after Sponsor approval) |
| K-1 document | Tax form PDF per LP, labeled by tax year | LP Investor (via Investor Portal; downloadable) |
| LP alert | Market opportunity, refinance offer, exit timeline update, or any Sponsor-initiated communication | LP Investor (via Investor Portal; Sponsor approves content before send) |
| Investor Portal news feed | Sponsor posts updates; agent drafts suggested language from financial data | LP Investor (read-only) |
| Variance alert (internal) | "YTD capex $150K vs. $120K budget. Distribution timing may be affected." | Sponsor only |

### Decision boundaries

| Decision | Agent or Human |
|---|---|
| Generate monthly report from financial data; calculate variance vs. SDA pro forma baseline | Agent — autonomous |
| Surface variances greater than 5% vs. budget with explanation | Agent — autonomous flag |
| Trigger draft distribution notice when Sponsor has indicated cash is available for distribution | Agent — generates draft; does not send |
| Generate K-1 document from provided tax data | Agent — generates document; does not send until Sponsor approves |
| Draft suggested language for Investor Portal news feed post | Agent — autonomous draft; Sponsor edits and approves before publish |
| Triage LP support requests by category (distribution question, document request, tax question) | Agent — autonomous triage; routes to Sponsor for response |
| Decide distribution amount and per-LP allocation | Sponsor decides; agent presents the math (pro rata based on LP ownership %) |
| Decide timing of distributions | Sponsor decides |
| Decide when to surface a refinance or early exit opportunity to LPs | Sponsor decides — agent does not initiate exit communications without Sponsor instruction |
| Send any communication to LP Investors | Requires Sponsor approval — agent generates and presents; does not send autonomously |
| Respond to LP support requests on behalf of Sponsor | Sponsor responds — agent drafts suggested reply for Sponsor to review and edit |

### Human review checkpoints

**Checkpoint 1 — Monthly report approval.**
Trigger: Financial data for the month is available (uploaded or pulled from mock Yardi integration).
Sponsor sees: Draft monthly report with auto-generated narrative, variance flags highlighted (any line >5% vs. budget shown in amber). Sponsor can edit any section.
Required action: Sponsor reviews, edits if needed, and clicks "Approve and publish to LP portal." Report does not go live until approved.

**Checkpoint 2 — Distribution approval.**
Trigger: Sponsor indicates cash is available for distribution (manual trigger).
Sponsor sees: Per-LP distribution amounts, calculation basis (pro rata % per LP × available cash after reserve retention), total outflow, impact on capital account balances.
Required action: Sponsor approves amounts and per-LP allocations. Agent generates distribution notices and sends to Investor Portal after approval is logged.

**Checkpoint 3 — K-1 delivery approval.**
Trigger: Tax year closes (typically January–February following the tax year); CPA provides K-1 data.
Sponsor sees: K-1 documents generated per LP (one per LP entity). Sponsor reviews for accuracy (LP name, EIN, allocation amounts).
Required action: Sponsor approves K-1 delivery. Agent sends K-1 PDFs to each LP's Investor Portal account; LPs receive a notification that their K-1 is available.

**Checkpoint 4 — Major announcement approval.**
Trigger: Any communication that goes beyond routine reporting — refinance opportunity, early exit timeline, restructuring, or any change to offering terms.
Sponsor sees: Draft communication with content, recipient list, and a note flagging that this constitutes a material update.
Required action: Explicit Sponsor approval required. If the communication affects offering terms or LP economic rights, the catalog recommends attorney review before send (flagged by agent; not enforced by agent).

### Failure modes

| Failure | Agent behavior |
|---|---|
| Expense overrun (capex blowout vs. budget) | Internal alert to Sponsor: "YTD capex $150K vs. $120K budget (125% of budget). Impact on cash-on-cash: Year 2 cash-on-cash drops from 6.2% to 5.1% at current run rate. Distribution timing may be affected. Recommend Sponsor update LP report narrative with explanation." Agent does not send an LP alert without Sponsor instruction. |
| Occupancy drop below SDA assumption | Internal alert: "September occupancy 85% vs. 92% SDA assumption. Estimated NOI impact: −$12K/month. If sustained, Year-3 DSCR drops to 1.21x (above 1.20 covenant floor; 1 bps headroom). Recommend monitoring. Lender covenant test is [date]." Sponsor decides whether to communicate to LPs. |
| Financial data not available by report due date | Surface to Sponsor: "Monthly financials for October not yet uploaded (due by Nov 5). Monthly report cannot be generated. Please upload financials or enter manually to proceed." Agent does not generate a report without data. |
| LP question received that agent cannot categorize | Triage flag to Sponsor: "Message from Ridgemont Capital LLC (2025-10-18): 'Can you explain how the preferred return accrues if the property is cash-flow negative in Year 1?' This is a legal/financial question — recommend Sponsor respond directly or consult attorney for phrasing." |
| K-1 data missing for one LP (EIN changed, LP entity restructured) | Flag: "K-1 for Patel & Mehta Investments cannot be generated — entity EIN on file does not match CPA's records. Contact Patel & Mehta to confirm current entity EIN before K-1 delivery." |

### Example: Bridgewater Flats walkthrough (Year 2, post-close)

Deal closed 2025-12-12. Investor Portal goes live for all 5 LPs at close. Renovation program begins 2026-Q1.

**Monthly report cycle (September 2026, 9 months post-close):**
Ironbridge (Co-Sponsor / property manager) uploads September financials from AppFolio. Agent processes: "September actuals: Collections $51,300 (94% of GPR; occupancy 93%). Operating expenses $13,100. NOI $38,200. vs. SDA budget NOI $38,500: variance −$300 (−0.8%, within tolerance). Renovation program: 8 units completed (of 60 target); average rent premium on renovated units $127/month (vs. $125 target — on track). Capex: $45,000 YTD (of $250K renovation reserve — 18%; on pace)."

Agent generates draft monthly report with narrative paragraph: "September performance was in line with budget. Renovation program is progressing on schedule with 8 of 60 units completed at a $127 rent premium, slightly above the $125 target. Occupancy remains strong at 93%. No material variances to report."

Marcus reviews the draft report. He adds a sentence about the OKC market (rates holding steady; no competitive new supply announced in the submarket). He clicks "Approve and publish." All 5 LPs see the report in Investor Portal on October 5.

**Q3 distribution (October 2026):**
Marcus indicates that Q3 cash flow is available for distribution: $45,000 total. Agent calculates per-LP allocation based on ownership %:
- Sunrise Capital Partners (32% LP ownership): $14,400
- Chen Family Office (30%): $13,500
- Harrington Ventures LLC (20%): $9,000
- Patel & Mehta Investments (12%): $5,400
- Ridgemont Capital LLC (6%): $2,700
Total: $45,000.

Marcus reviews, confirms amounts are correct, and approves. Agent generates distribution notices for each LP in Investor Portal. LPs receive notifications: "Q3 2026 distribution of $[X] has been processed. Wire expected by October 20."

**Ridgemont LP question (October 10):**
Ridgemont Capital LLC messages via Investor Portal: "Why is my distribution only $2,700 when Sunrise gets $14,400?" Agent triages: "LP question received — ownership % explanation needed. Suggest reply: 'Distribution is allocated pro rata based on each LP's ownership percentage of the total equity raise. Ridgemont contributed $150,000 (6% of the $2,500,000 LP raise), so your Q3 distribution is 6% of $45,000 = $2,700. Sunrise contributed $800,000 (32%) so their distribution is $14,400.' Review and send?" Marcus reviews the suggested reply, edits to add a warmer tone, and sends.

**K-1 delivery (February 2027, for tax year 2026):**
CPA provides K-1 data for all 5 LPs. Agent generates 5 K-1 PDFs. Marcus reviews each for LP name, EIN, and allocation amounts. One issue: Patel & Mehta's K-1 shows a different EIN than the subscription agreement. Agent flagged this. Marcus contacts Patel & Mehta; they confirm entity restructuring in Q3 2026 and provide the updated EIN. Marcus updates the record; agent regenerates the corrected K-1. Marcus approves all 5. Agent delivers to Investor Portal; LPs receive: "Your 2026 K-1 is now available for download."

---

## Build priority rationale

| Priority | Agent | Rationale |
|---|---|---|
| P1 | Underwriter Agent | Highest-friction pain point for Sponsors today (manual OM re-entry into SDA). Unlocks the sourcing workflow. Required for any prototype demo to show value in the first 5 minutes. Prerequisite for DD Agent (SDA v1 is an input to DD financial verification). |
| P2 | DD Agent | Supports the magic-moment screen (multi-persona DD vault with AI risk scoring). Addresses the highest-friction stage in the deal lifecycle. Demonstrates cross-persona value (Sponsor, Lender, Attorney each see persona-filtered DD summary). |
| P3 | Capital Raise Agent | Addresses a distinct pain point (LP commitment tracking) but is sequential to sourcing and underwriting. Cannot demo credibly until a deal exists (P1 and P2 must exist). High LP/Sponsor value but narrower build scope. |
| P4 | LP Relations Agent | Post-close by definition. Cannot be demonstrated until P3 (Capital Raise Agent) has funded a deal. Long tail of value (ongoing asset management) but not a day-1 prototype priority. |

---

## Open questions for engineering

Before building any agent scaffold, the following must be resolved with the architect agent:

1. **OCR pipeline selection.** What OCR/document-parsing service handles the three Bridgewater input formats (polished PDF, flyer, raw multi-file dump)? AWS Textract, Azure Document Intelligence, or a hosted LLM with vision? Trade-offs: cost, accuracy on financial tables, handling of scanned images.

2. **Confidence score schema.** How is "confidence" defined and stored per field? Binary (high/low), ordinal (high/medium/low), or a numeric 0–1 score? Must be consistent across all four agents.

3. **Agent state machine.** Each agent has defined checkpoints. How is the checkpoint state persisted (deal record fields vs. separate agent-run log)? How does the UI know to show "waiting for Sponsor approval" vs. "agent running" vs. "agent complete"?

4. **External communication gating.** The consent checkpoint principle requires that no agent sends a communication to an LP, lender, or attorney without Sponsor approval logged with a timestamp. What is the technical enforcement mechanism (approval record in the DB before the send job is queued)?

5. **SDA model format.** The Underwriter Agent normalizes OM data into SDA structure. Is the SDA model stored as a structured JSON object (mapped from SDA v2.8 tab anatomy) or as a computed set of fields? This determines how future scenario versioning and sensitivity toggling are built.

6. **Mock integrations for prototype.** Which integrations are MSW-mocked in the prototype? Candidates: Yardi (LP Relations Agent monthly financials), CoStar (market rent comps for Underwriter Agent), DocuSign (subscription signing flow for Capital Raise Agent).

These questions are handed off to the `architect` agent for the RFC on agent scaffolding. Do not resolve them in this catalog.

---

## Sources

- Persona definitions and JTBD: `docs/domain/personas.md`
- Deal lifecycle and stage definitions: `docs/domain/deal-lifecycle.md`
- SDA v2.8 anatomy and agent integration points: `product/strategy/sda-v28-anatomy.md`
- Canonical deal numbers and named parties: `product/strategy/canonical-deal.md`
- Closing stage brief (Closing Prep Agent reference): `product/PRDs/closing/brief.md`
- Vertical-slice prototype PRD: `product/PRDs/vertical-slice-prototype-prd.md`
- Feature index: `feature-index.yaml`
