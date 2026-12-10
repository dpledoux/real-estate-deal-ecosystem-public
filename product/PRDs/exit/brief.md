# Stage Brief: Exit

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 Exit stage build.

---

## Stage summary

Exit mirrors the acquisition lifecycle from the seller's perspective. When Sponsor Marcus Delgado decides to sell Bridgewater Flats (target: Q4 2030), the product surfaces a "Selling mode" on the deal page that switches the stage view to seller-side artifacts while preserving the full acquisition history.

In the Bridgewater Flats scenario: Target exit Q4 2030 at $13,500,000 (4.50% exit cap rate on Year 5 NOI of $607,500). LP final distributions projected Q1 2031 (allowing time post-sale for waterfall calculation, K-1 preparation, and wire processing).

Exit re-engages Broker (now as the listing broker) and Attorney; Title re-engages for the new deed recording. The Lender is paid off at exit (loan payoff from sale proceeds). LP Investors receive their distributions in the Investor Portal.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Sponsor / GP | Primary | Making the exit decision; engaging listing broker; approving LOI terms (now as seller); executing sale close; calculating and distributing LP waterfall |
| Broker | Primary | Listing the property; marketing to buyers; facilitating the sale process; negotiating on Sponsor's behalf |
| Attorney | Secondary | Reviewing PSA from seller's side; entity resolutions; coordinating with buyer's counsel; preparing closing binder |
| Lender | Secondary | Receiving payoff from sale proceeds; releasing lien; lender's involvement ends at payoff |
| Title | Secondary | Recording new deed; managing seller-side escrow; same role as Stage 4 (Closing), now reversed |
| LP Investor | Primary (Investor Portal surface) | Receiving distribution notices; reviewing final waterfall calculation; downloading final K-1; confirming wire received |

---

## Key JTBD for this stage

**Sponsor:** "I want to execute a clean sale, distribute LP proceeds accurately according to the waterfall, and issue final K-1s — all without a spreadsheet and three email threads."

**Broker:** "I want to run the listing process efficiently and get to a signed PSA quickly."

**LP Investor:** "I want to know exactly how much I'm getting, when the wire is coming, and receive my final K-1."

---

## Artifacts produced / consumed

| Artifact | Direction | Who produces | Who consumes |
|---|---|---|---|
| Exit decision record | Produced | Sponsor (marks deal "For Sale") | All — triggers Selling Mode |
| Listing OM (LP-facing summary — optional) | Produced | Sponsor | LP Investor (Investor Portal update) |
| Buyer LOI (Sponsor receives as seller) | Consumed | Buyer's broker | Sponsor, Attorney |
| PSA (Sponsor as seller) | Produced | Buyer's counsel | Sponsor, Attorney |
| Final audited financials | Produced | CPA / property manager | Buyer's lender (required) |
| Settlement statement (ALTA — sale) | Produced | Title | Sponsor, Attorney; itemizes sale proceeds and payoffs |
| Payoff letter (lender) | Consumed | Berkadia | Title (to clear lien) |
| Deed (new — to buyer) | Produced | Title / recorder | Buyer |
| LP waterfall calculation | Produced | Sponsor (system-assisted) | LP Investor (Investor Portal) |
| Distribution notices | Produced | Sponsor | LP Investor (Investor Portal) |
| Wire confirmations (LP distributions) | Produced | Sponsor → LPs | LP Investor |
| Final K-1 (per LP entity) | Produced | CPA / fund administrator | LP Investor (Investor Portal download) |

---

## LP waterfall at exit (Bridgewater Flats)

The exit waterfall distributes $13.5M sale proceeds in the following priority order:

1. Loan payoff — $6.5M to Berkadia (outstanding principal, net of 5-year amortization; approximately $5.8M–$6.0M)
2. Preferred equity payoff — $1.0M to Ironbridge Preferred LLC + 5 years of 6% preferred return ($300K total = $1.3M)
3. Return of LP capital — $2.5M to the five LPs pro rata
4. GP co-invest return — $250K to Westbridge Capital Partners LLC (pari passu with LPs to this point)
5. Preferred return to LPs and GP co-invest — 6% annually on contributed equity (accumulated over 5 years)
6. GP catch-up — 20% of all profits above pref (the promote); 70% Westbridge / 30% Ironbridge of GP promote
7. Residual distribution — 80% LP / 20% GP split of remaining proceeds

Target return metrics per the SDA: 1.80x–2.00x equity multiple; 14%–17% leveraged IRR.

The LP waterfall calculation view in the prototype should show all five LP entities (Sunrise Capital Partners, Chen Family Office, Harrington Ventures, Patel & Mehta Investments, Ridgemont Capital) with their pro rata distribution amounts.

---

## AI agents involved

**LP Relations Agent** (re-triggered for exit communications)
- Input: Final sale terms, waterfall calculation output, LP roster with distribution amounts
- Output: Draft "Exit announcement" LP update for Investor Portal; per-LP distribution notices with individual amounts
- Boundary: Sponsor reviews and publishes; agent does not distribute funds or contact LPs directly

**No dedicated Exit Agent in prototype v1.** Waterfall calculation is displayed from the SDA exit scenario; distribution amounts are calculated deterministically, not by an AI agent.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| LP waterfall is calculated in a separate Excel spreadsheet that's not connected to the SDA | Exit view pulls from the active SDA version (exit scenario); waterfall is calculated in-product and shown per LP entity |
| LP final distribution amounts calculated manually per LP | Per-LP distribution amounts calculated from their pro rata share (check size / total LP equity) × total LP distribution amount |
| Final K-1 delivery by email or paper mail | Investor Portal: K-1 uploaded by CPA; LP downloads from their portal session |
| "When is my wire coming?" LP calls | Investor Portal: distribution status with wire date displayed; LP self-serves |
| Selling mode not visible in existing deal record — deal history is lost when a new sale record is opened | Deal page "Selling mode": same record, stage indicator extends past Asset Management to Exit; full acquisition history preserved in read-only view |

---

## Integration hooks (other personas and stages)

- Exit decision by Sponsor → triggers "Selling Mode" on deal page; Broker re-engages (if Sponsor invites them)
- Sale closing → deal transitions to "Exited" status; Investor Portal transitions to "Final Distribution" mode for LPs
- K-1 uploaded by CPA → LP Investor receives notification in Investor Portal; document appears in their tax documents section
- All LP distributions marked "funded" → deal record archived; accessible in historical pipeline view
- Payoff of Berkadia loan → Lender's involvement ends; their view is locked to read-only historical record

---

## Validation questions for syndicators

1. Do you engage a selling broker for every exit, or do you ever go off-market? How do you decide?
2. How do you calculate the final LP waterfall — in the SDA, a separate Excel model, or by hand? Who reviews it for accuracy before you send distribution notices?
3. How do you deliver K-1s today — through a CPA who mails them, or through a portal? When do LPs typically receive their K-1 relative to the sale closing date?
4. After a deal exits, do LPs stay in your investor database for future deals? How do you manage that relationship continuity?
5. Have you ever had a dispute with an LP about distribution amounts? What caused it, and how was it resolved?
