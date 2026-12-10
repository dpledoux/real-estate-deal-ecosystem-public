# Stage Brief: Closing

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 Closing stage build.

---

## Stage summary

Closing is the legal transfer of ownership. It begins when the PSA is fully executed and all DD conditions are satisfied, and ends when the deed is recorded and funds are disbursed. In commercial real estate, the "closing" is an event (often a single day), not a stage with weeks of back-and-forth — but the PREPARATION for closing is a 2–4 week coordination sprint among Attorney, Title, and Lender.

In the Bridgewater Flats timeline: DD closes 2025-11-21; closing target 2025-12-12 (21 days between DD close and closing). Attorney is David Nkemdirim (Crowe & Dunlevy); Title is Patricia Weston (First American); Lender is Sarah Okafor (Berkadia).

The Closing stage is where Attorney and Title move from secondary to co-primary. The Sponsor's role shifts from active driver to approver — they sign documents, wire equity, and track progress against the closing checklist.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Attorney | Primary | Drafts and reviews closing docs; prepares closing checklist; resolves outstanding title exceptions; coordinates signing; issues closing binder |
| Title | Primary | Issues title insurance policy; coordinates signing event; manages escrow; disburses funds; records deed |
| Lender | Primary | Funds the loan ($6.5M); confirms all loan conditions satisfied (COI, survey, environmental clear, title insurance binder); wires loan proceeds |
| Sponsor / GP | Secondary | Signs as buyer; wires equity ($2.5M LP raise + $250K GP co-invest); tracks closing checklist; coordinates with Co-Sponsor (Jennifer Holt / Ironbridge) |
| Broker | Secondary | Receives commission at closing; tracks closing date; limited involvement beyond confirming settlement statement |
| LP Investor | Hidden | Capital Raise officially closes when equity is funded; LPs receive capital call notice in Investor Portal (if not already issued pre-close) |

---

## Key JTBD for this stage

**Attorney:** "I want every closing document in the right version, signed by the right parties, on the right timeline — and I want to see at a glance what's still outstanding."

**Title:** "I want to confirm title is clear, coordinate the signing and funding event, and get the deed recorded — fast and without errors."

**Lender:** "I want to confirm every loan condition is satisfied before I wire $6.5M."

**Sponsor:** "I want to know that closing is on track and see exactly what is blocking it — without calling David Nkemdirim every day."

---

## Artifacts produced / consumed

| Artifact | Direction | Who produces | Who consumes |
|---|---|---|---|
| Closing checklist | Produced | Attorney (David Nkemdirim) | Sponsor, Attorney, Title, Lender |
| Final signed PSA | Produced | Both parties (via Attorney) | All; "Signed" badge in vault |
| Deed (executed pre-recording) | Produced | Seller's counsel (Linda Marsh) | Title (for recording), Attorney |
| Settlement Statement (ALTA) | Produced | Title | All parties; itemizes all funds |
| Loan documents (note, deed of trust) | Produced | Lender's counsel | Sponsor (signs), Title |
| COI (Certificate of Insurance) | Produced | Sponsor / insurance broker | Lender (required condition), Title |
| Title insurance commitment → policy | Produced | Patricia Weston / First American | Lender (required condition), Sponsor |
| Survey (if not already in DD vault) | Consumed from DD | Surveyor | Title, Lender |
| Wire confirmation (equity) | Produced | Sponsor → Title escrow | Title, Lender |
| Wire confirmation (loan proceeds) | Produced | Berkadia → Title escrow | Title, Sponsor |
| Recorded deed | Produced | Title (via county recorder) | Sponsor, Attorney |
| Closing binder | Produced | Attorney | Sponsor, Lender |
| Capital call notice (LP equity) | Produced | Sponsor → LPs | LP Investor (via Investor Portal) |

---

## AI agents involved

**Closing Prep Agent** (supporting role)
- Input: closing checklist items + document vault status (which items are uploaded, which are signed)
- Output: outstanding items summary; "blocking" flag for each missing item (e.g., "COI not yet uploaded — this is a Lender condition")
- Boundary: Agent flags; Sponsor and Attorney act. Agent does not modify the checklist.
- Trigger: Agent run available on-demand from the Closing tab; can be re-run as items are resolved

No other agents active at Closing. Underwriter Agent is available if Sponsor makes closing true-up adjustments to the SDA (e.g., final loan terms differ from term sheet).

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| Closing checklist scattered across email threads and a Word doc | Closing checklist in the product: items by category (legal, title, lender, Sponsor), assignee, due date, status (not started / in progress / complete) |
| Lender calling to ask if COI has been uploaded | Lender has read-only access to see closing docs relevant to their conditions; COI upload triggers notification |
| Wrong version of the PSA sent to title for signing | Vault enforces signed version as canonical; title sees the "Signed" version badge; prior drafts are archived |
| Closing binder not assembled until after closing | Attorney can begin assembling closing binder sections as docs are signed; Sponsor tracks binder completeness |
| Settlement statement surprises (unexpected fees) | ALTA settlement statement uploaded by Title; Sponsor reviews before signing; Closing Prep Agent flags any line that diverges from the estimated closing costs in the SDA |

---

## Closing checklist categories (Bridgewater Flats)

| Category | Key items | Primary responsible |
|---|---|---|
| Legal | PSA signed (final), seller entity resolutions, buyer entity resolutions, deed executed | Attorney (Nkemdirim) |
| Title | Title commitment updated, all exceptions resolved or insured over, survey approved, payoff letters from seller liens | Title (Weston) |
| Lender | Loan docs fully executed, COI uploaded and approved, environmental clear letter, appraisal delivered, survey approved | Lender (Okafor) |
| Sponsor | Equity wire confirmed ($2.5M LP + $250K GP co-invest), GP co-invest authorization from Ironbridge | Sponsor (Delgado) |
| Capital Raise | All LP subscription agreements signed, capital call funded, LP equity wired to Title escrow | Sponsor (Capital Raise surface) |

---

## Integration hooks (other personas and stages)

- Closing binder produced at closing → preserved in document vault under "Closing" category; accessible post-close in Asset Management stage
- Deed recorded → deal transitions to Asset Management; Sponsor's deal page advances to AM stage automatically
- LP equity funded at closing → Capital Raise surface updates: all commitments marked "funded"; Investor Portal updated
- Capital call notice issued → LP Investor sees it in Investor Portal immediately
- SDA final true-up (closing costs, actual loan terms) → SDA v4 (Closing true-up); this version is the baseline for Asset Management NOI tracking
- Closing commission paid to Ryan Castellano (Broker) → recorded in settlement statement; Broker's involvement ends

---

## Validation questions for syndicators

1. How long does your typical closing prep sprint take between DD closing and actual closing day? Is 21 days (Bridgewater timeline) realistic?
2. Who creates the closing checklist on your deals — your attorney, or do you maintain your own version? Do both exist simultaneously?
3. How many times has a deal been delayed at closing because of a document issue (wrong version, missing signature, lender condition not cleared)? What's the most common cause?
4. Does your title company have any digital communication channel with you today, or is everything by phone and email?
5. When do you issue the LP capital call — before closing, at closing, or immediately after? How do LPs typically wire funds?
