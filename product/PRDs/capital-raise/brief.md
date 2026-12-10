# Stage Brief: Capital Raise (Parallel Surface)

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 Capital Raise surface build.

---

## Stage summary

Capital Raise is a parallel workstream — not a sequential stage — that runs from approximately LOI acceptance through Closing. Some Sponsors begin pitching LPs before LOI (to pre-qualify interest); others wait until PSA execution. In the Bridgewater Flats scenario, Marcus Delgado begins soft-pitching the deal to his LP roster when the LOI is accepted (2025-10-10), and all five LP commitments are secured before DD closes (2025-11-21).

This surface is the product area where the Sponsor gets the most leverage: instead of tracking five separate LP relationships across email threads, a spreadsheet, and verbal conversations, they have one dashboard showing every LP's status, check size, commitment stage, and next action.

Capital Raise is the second most important surface in the prototype (DD is first). It is the surface most likely to produce the "aha moment" for a Sponsor who is actively fundraising.

---

## Primary personas

| Persona | Role | What they do on this surface |
|---|---|---|
| Sponsor / GP | Primary | Manages the LP roster; tracks commitment status; creates the offering; sends subscription documents; issues capital calls; tracks funding |
| LP Investor | Primary | Reviews the offering (terms, PPM, subscription agreement); commits; signs subscription docs; wires funds; tracks their own commitment status |
| Broker | N/A | No access to Capital Raise surface; Broker-LP relationships are not brokered through this product |
| Lender | N/A | Lender does not see LP commitment data; capital raise is Sponsor-private |
| Attorney | Hidden | Attorney may review the PPM or subscription agreement docs in the vault, but does not have access to the LP commitment ledger |
| Title | N/A | Not engaged in Capital Raise |

---

## Key JTBD for this surface

**Sponsor:** "I want to see at a glance: how much have I raised, who has committed, who is soft-circled, who I haven't contacted yet — and what my next action is for each LP."

**LP Investor:** "I want to review the deal terms, commit, and sign — without having to email back and forth for documents."

---

## Offering structure (Bridgewater Flats)

| Field | Value |
|---|---|
| Offering type | 506(b) — no general solicitation; up to 35 non-accredited permitted (all LPs here are accredited) |
| Total equity raise | $2,500,000 (LP common equity) |
| Minimum check | $100,000 |
| Preferred return | 6% annually |
| GP promote | 20% of profits above preferred return |
| GP co-invest | $250,000 (Westbridge Capital Partners, pari passu with LP equity through pref) |
| Carried interest split | Westbridge 70% / Ironbridge 30% of GP-level promote |
| Subscription deadline | Before DD closes (2025-11-21) |
| Capital call date | At or before Closing (2025-12-12) |

---

## LP commitment ledger (Bridgewater Flats)

| LP entity | Check size | Status | Next action |
|---|---|---|---|
| Sunrise Capital Partners | $800,000 | Hard committed | Capital call issued; waiting on wire |
| Chen Family Office | $750,000 | Hard committed | Subscription signed; capital call to issue |
| Harrington Ventures LLC | $500,000 | Soft circled | Follow up — subscription docs sent; not yet signed |
| Patel & Mehta Investments | $300,000 | Hard committed | Capital call issued; waiting on wire |
| Ridgemont Capital LLC | $150,000 | Soft circled | First-timer; needs call to walk through portal |
| **Total** | **$2,500,000** | **$1,800,000 hard / $650,000 soft** | |

Progress: 72% hard-committed against $2.5M target. 100% of raise soft-circled.

---

## Artifacts produced / consumed

| Artifact | Direction | Who produces | Who consumes |
|---|---|---|---|
| Sponsor offering memorandum (LP-facing) | Produced | Sponsor | LP Investor (via Investor Portal or direct share) |
| PPM (Private Placement Memorandum) | Produced | Attorney + Sponsor | LP Investor |
| Subscription agreement | Produced | Attorney | LP Investor (signs); Sponsor (countersigns) |
| LP commitment ledger | Produced | System (from Sponsor entries + LP actions) | Sponsor |
| Capital call notice | Produced | Sponsor | LP Investor |
| Wire confirmation | Produced | LP Investor (bank) | Sponsor |
| Offering terms summary | Produced | System (from SDA outputs) | LP Investor (Investor Portal offering view) |

---

## AI agents involved

**Capital Raise Agent** (supporting role)
- Input: Sponsor's LP roster + target check sizes; offering terms from SDA (IRR, equity multiple, preferred return)
- Output: Offering summary pre-populated with deal metrics; LP status snapshot; suggested "next action" per LP based on status
- Boundary: Sponsor reviews all outputs; agent does not contact LPs or send emails/notifications
- Trigger: Sponsor activates Capital Raise surface on the deal; agent seeds the offering summary and LP list

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| LP commitment status tracked in a spreadsheet with verbal confirmations | Capital Raise tab: live commitment ledger with explicit status (soft / hard / funded) per LP |
| "How much have we raised?" answered by opening the spreadsheet and doing math | Progress bar: raised vs. target ($1.8M hard / $2.5M target = 72%); displayed prominently on Capital Raise tab and on the deal page summary |
| Subscription documents sent by email → signed via DocuSign → confirmation emailed back → manually updated in spreadsheet | Subscription status tracked per LP: sent, viewed, signed (UI flow for this; DocuSign wired as an API shape, not real integration in prototype) |
| Sponsor doesn't know who to contact next | "Next action" column per LP; Capital Raise Agent surfaces suggested next steps per status |
| Capital call process is manual (email + wire instruction + follow-up) | Capital call issuance creates a record; LP sees it in Investor Portal; Sponsor sees funding status per LP |

---

## Integration hooks (other personas and stages)

- Capital Raise surface opens when Sponsor marks LOI as accepted (configurable — some Sponsors open it earlier)
- Offering terms auto-populated from current active SDA version (IRR, equity multiple, preferred return, hold period)
- Subscription agreements signed by LPs feed into the Investor Portal (LP sees their signed documents there)
- All LP equity funded → Capital Raise status transitions to "closed"; Closing stage shows LP equity line item as "funded"
- Post-close: Capital Raise surface becomes read-only (except for Sponsor admin actions like distribution issuance)
- Capital call notice issued → LP Investor sees it immediately in Investor Portal

---

## Validation questions for syndicators

1. When do you first pitch a deal to LPs — before LOI, at LOI acceptance, or after PSA? Does it vary by deal or by LP relationship?
2. Do you use a formal PPM for every deal, or do you sometimes close on a simpler subscription agreement without a full private placement memo?
3. How do you track soft circles vs. hard commits today — a spreadsheet, a CRM, a whiteboard? What is the biggest failure mode in that process?
4. Do your LPs have a consistent wire process, or do you have to chase different LPs differently? What causes capital call wire delays?
5. Have you ever had an LP back out after soft-circling? How did you handle it, and how did it affect your timeline?
