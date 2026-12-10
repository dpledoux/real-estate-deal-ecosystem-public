# Magic Moment: The Screen That Sells It

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../PRDs/vertical-slice-prototype-prd.md)
**DD brief:** [`product/PRDs/dd/brief.md`](../PRDs/dd/brief.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](canonical-deal.md)

---

## The chosen magic moment: DD Multi-Persona Doc Vault with AI Summarization

**Why this screen, not the others.**

Three candidate screens were evaluated:

**Candidate 1 — DD multi-persona doc vault with AI summarization.** The Sponsor opens the DD tab and sees all documents organized by category (Physical, Environmental, Financial, Legal, Title), each with a one-sentence AI summary and a risk flag. Click one document and see the full content. Click "DD Summary" and see the DD Agent's synthesis across all parties — with a risk score by category and a "Blocking items" panel.

**Candidate 2 — Live capital-raise progress.** The Sponsor opens the Capital Raise tab and sees five named LPs with check sizes, commitment status, total raised vs. target, and "next action" per LP.

**Candidate 3 — Multi-persona deal page with role-switching.** The Sponsor views the DD stage from full Sponsor view, then clicks "View as Lender" and sees only lender-relevant docs and covenant tracking, then "View as Attorney" and sees the closing checklist.

**Why Candidate 1 wins:**

The DD stage is the moment of peak Sponsor cognitive load. Five parties are simultaneously active. Documents are arriving from four different sources in four different formats. The Sponsor is managing a 30-day countdown while lender, attorney, title, and broker each need something different. Today, that coordination happens entirely in email — no structure, no synthesis, no signal of what is blocking.

The DD doc vault is the "holy shit, I need this" moment because:

1. It is immediately recognizable from pain. Every syndicator has experienced the chaos of DD coordination. The moment they see organized, AI-summarized, risk-flagged documents for a deal they recognize, the aha reaction is visceral — not abstract.

2. It concentrates the product's three biggest bets in a single view: (a) multi-persona access control (right people see the right documents), (b) document intelligence (AI summary + risk flag on every doc), and (c) status coordination without phone calls (each party's document contributions tracked). No other candidate screen makes all three bets visible simultaneously.

3. It is the surface that most differentiates from the existing tool stack. Dropbox doesn't summarize documents or apply risk flags. Email has no structure. SyndicationPro has an LP portal but no DD room. The DD vault is the clearest "you can't build this in your current stack" moment.

4. The Capital Raise screen (Candidate 2) is a close second and is highly effective with sponsors who are mid-raise. But it doesn't land with sponsors who are pre-LOI or post-close. The DD screen works for every syndicator who has ever been through DD — which is every active syndicator.

5. The role-switching screen (Candidate 3) is powerful but requires explanation — "let me show you what a lender sees." It's a demonstration feature, not a self-evident aha. The DD vault is self-evident.

---

## What the screen shows: a spec for the designer

This is the "first 5 seconds" framing — what a syndicator sees when they open the DD tab for the first time in a demo.

### Top-level structure

```
[Deal header: Bridgewater Flats | DD Stage | 14 days remaining | 72% capital raised]

[AI DD Summary button]                       [3 items blocking] [12 items complete]

Document categories (left nav or tab row):
  All (28 docs) | Physical (6) | Environmental (2) | Financial (4) | Legal (8) | Title (4) | Lender (4)

[Default view: All, sorted by category]
```

### Document list view (each document row)

```
[Category badge] [Doc name]                [Uploaded by]  [Date]  [Signed badge if signed]  [Risk flag if flagged]
                 [One-sentence AI summary]
```

Example rows for Bridgewater Flats:

```
PHYSICAL     Property Condition Report — Bridgewater Flats        Sponsor   Oct 28   ---      [!] Medium
             "Roof replaced 2019; HVAC 60% past useful life; inspector recommends $85K capital reserve."

PHYSICAL     Structural Inspection Report                          Sponsor   Oct 29   ---      ---
             "No structural deficiencies found; exterior stairwells show minor weathering."

ENVIRONMENTAL  Phase I Environmental Site Assessment               Sponsor   Nov 01   ---      ---
             "No recognized environmental conditions identified; standard 30-year site history clear."

FINANCIAL    Rent Roll — Updated (as of Oct 15, 2025)             Broker    Nov 02   ---      [!] Low
             "60 units; avg rent $876; 2 units vacant; 8 units month-to-month."

FINANCIAL    T-12 Operating Statement                             Broker    Nov 02   ---      ---
             "T-12 NOI $498,340; variance from OM pro forma: -$1,660 (within 1% — acceptable)."

LEGAL        PSA — Draft v2                                       Attorney  Nov 05   ---      ---
             "Draft PSA v2; seller requested 5-day extension on inspection contingency — open item."

LEGAL        PSA — Draft v3 (CURRENT)                            Attorney  Nov 08   ---      ---
             "v3 incorporates $500K renovation credit; contingency language resolved."

LENDER       Term Sheet — Berkadia (signed)                       Lender    Nov 05   [Signed] ---
             "4.75% fixed; $6.5M; 65% LTV; 25-year amortization; 5-year term; commitment by Nov 18."

TITLE        Title Commitment — First American                    Title     Nov 03   ---      [!] Low
             "2 title exceptions pending resolution: (1) easement to OGE on NE corner; (2) old HOA lien."
```

### AI DD Summary (modal or panel — opens on "AI DD Summary" click)

```
DD Summary — Bridgewater Flats
Generated by DD Agent  |  Based on 28 documents  |  Nov 10, 2025

Risk score by category:
  Physical:       MEDIUM  — HVAC capital reserve recommended ($85K)
  Environmental:  CLEAR   — Phase I found no recognized environmental conditions
  Financial:      LOW     — T-12 NOI within 1% of OM pro forma; updated rent roll consistent
  Legal:          LOW     — PSA v3 executed; all open items resolved per attorney (David Nkemdirim)
  Title:          LOW     — 2 exceptions; OGE easement is standard utility easement (insurable);
                           HOA lien — attorney has requested payoff letter from seller

Blocking items (3):
  [!] HOA lien payoff letter — not yet received from seller [Owner: Broker — Ryan Castellano]
  [!] Loan commitment letter — expected Nov 18 [Owner: Lender — Sarah Okafor]
  [!] COI (Certificate of Insurance) — not yet uploaded [Owner: Sponsor — Marcus Delgado]

No action required on:
  Physical, Environmental, Financial, Legal (PSA), Title commitment
```

### Blocking items panel (always visible, not inside the modal)

```
3 items blocking             [See all]
[!] HOA lien payoff letter   Broker   Nov 15 due
[!] Loan commitment          Lender   Nov 18 due
[!] COI upload               Sponsor  Nov 18 due
```

---

## What a syndicator says in the first 5 seconds

The screen should answer these questions without any explanation from the demo host:

1. "What deal is this?" — Deal header: Bridgewater Flats.
2. "How much time do I have left in DD?" — 14 days remaining.
3. "What's blocking?" — 3 items blocking, visible without a click.
4. "Are the important docs in order?" — Physical risk flagged (HVAC); environmental is clear; legal is resolved; visible from the document list.
5. "Can I drill into any of this?" — Yes: click any row for the full document; click "DD Summary" for the AI synthesis.

A syndicator who has been through DD in the past will recognize the scenario, recognize their own pain (chasing 5 parties, not knowing what's blocking), and immediately understand the value: "I can see everything in one place, and the AI has already told me what matters."

---

## Design instructions for the designer

1. The document list is the hero. The AI summary panel is secondary — it's a click away, not the first thing seen.
2. Risk flags must be visually unambiguous: a color-coded badge (not a subtle icon). The HVAC flag should catch the eye immediately.
3. "Blocking items" panel is always visible — not a click-to-reveal. Syndicators are conditioned to look for what's blocking; make it effortless.
4. Persona-filtered view toggle: a "Viewing as: Sponsor" pill with a "Switch role" dropdown must be visible in the header. This is how the Sponsor switches to "View as Lender" and sees only the lender package rows. The magic of multi-persona access control should be demonstrable with one click from this screen.
5. Signed badge: the Berkadia term sheet "Signed" badge should be distinct from draft documents. Attorney mental model: signed = final; everything else is noise.
6. AI summary text (one sentence per doc) is NOT expandable on the list view. It is a triage tool. Full document is one click.
7. "DD Summary" button is prominent but not the primary CTA. Sponsor reviews the list first; summary is for synthesis.
8. First-time viewer density: the screen can be information-dense — this persona is a syndicator, not a casual user. Do not over-simplify.

---

## Build priority implication

The DD stage is P10 Stage 1 — the first surface built in the prototype — because:

- It is the magic moment screen. If it doesn't work, the prototype doesn't land.
- It exercises the most cross-cutting concerns: role-gating, document vault, AI agent output rendering, multi-party status tracking.
- Every other stage surface re-uses the patterns established here (document vault, party status, AI summary). DD is the pattern-setter.
- The first external validator walkthrough (Eric Nelson / Shane Brooks) should be scheduled immediately after P10 Stage 1 is clickable.
