# Stage Brief: Underwriting (Continuous Tab)

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**SDA anatomy:** [`product/strategy/sda-v28-anatomy.md`](../../strategy/sda-v28-anatomy.md)
**Deep PRD:** Drafted JIT before P10 Underwriting tab build.

---

## Stage summary

Underwriting is NOT a sequential deal stage. It is a continuous Sponsor activity that runs from first look (Sourcing) through final distribution waterfall (Exit). Archive evidence shows 30+ SDA versions on a single deal. The SDA is updated whenever: a new property data point arrives, lender terms change, DD findings alter assumptions, or market conditions shift.

Design implication (from `docs/domain/deal-lifecycle.md`): do not create an "Underwriting" stage in the six-stage pipeline. Instead, surface the SDA and financial model tracking as a persistent tab available at every stage. This brief covers that tab.

---

## Primary personas

| Persona | Role | What they do in the Underwriting tab |
|---|---|---|
| Sponsor / GP | Primary | Owns the SDA; creates new versions; reviews Underwriter Agent output; runs sensitivity scenarios; tracks return metrics over time |
| LP Investor | Hidden | Does not see the SDA or version history; sees only offering terms (IRR, equity multiple, preferred return) on their Offering tab |
| Broker | N/A | Does not see the Underwriting tab; their OM is the input to the tab, not a view of it |
| Lender | Hidden | Sees stabilized DSCR and key financial metrics in the lender package view; does not see SDA version history or GP/LP waterfall |
| Attorney | N/A | Does not see the Underwriting tab |
| Title | N/A | Does not see the Underwriting tab |

---

## Key JTBD for this surface

**Sponsor:** "I need to know which version of my underwriting model is live, what changed since last time, and what my returns look like under a stress scenario — without opening four different Excel files."

---

## Artifacts produced / consumed

| Artifact | Direction | Notes |
|---|---|---|
| SDA version (v1, v2, ... vN) | Produced | Each version is append-only; active version is badged; prior versions archived and viewable |
| Underwriter Agent output | Consumed → SDA v1 | Agent produces normalized inputs; Sponsor approves before SDA version is committed |
| Sensitivity scenarios (Base / Bull / Bear) | Produced | Three scenario columns on key return metrics |
| Key metrics snapshot | Produced | IRR, equity multiple, cash-on-cash, DSCR, cap rate — at the active version level |
| Delta note | Produced | Sponsor-authored note on what changed from prior version (e.g., "Updated T-12 after DD rent roll review") |

---

## SDA key inputs and outputs (from `sda-v28-anatomy.md`)

**Key inputs (Underwriter Agent extracts from OM; Sponsor confirms):**
- Acquisition price, units, year built
- As-is NOI (T-12 basis), stabilized NOI (pro forma)
- Vacancy rate, expense ratio assumptions
- Debt terms (LTV, rate, amortization, term)
- Renovation budget and timeline
- Rent growth rate, exit cap rate, hold period
- GP/LP waterfall: preferred return, promote, co-invest

**Key outputs (displayed in Underwriting tab):**
- Leveraged IRR, equity multiple, cash-on-cash (Years 1–5)
- DSCR (as-is and stabilized)
- Yield on cost
- LP preferred return coverage
- Sensitivity table: IRR vs. exit cap rate / rent growth

**Bridgewater Flats targets:**
- Equity multiple: 1.80x – 2.00x
- Leveraged IRR: 14% – 17%
- Average cash-on-cash: 6% – 8% (Years 2–5)
- Preferred return: 6% annually
- GP promote: 20% above pref

---

## AI agents involved

**Underwriter Agent** (seeding the tab, not continuously running)
- Runs once per new broker OM upload or when Sponsor manually triggers a re-parse
- Each run produces candidate inputs, not a committed version
- Sponsor creates an SDA version from the candidate inputs after review

No other agents are active in the Underwriting tab. Sensitivity scenario generation is deterministic math, not an AI agent.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| 30+ SDA versions saved as files like "SDA_BridgewaterFlats_v8_FINAL_use this.xlsx" | Append-only version history; active version badged; each version has a timestamp + delta note |
| No way to compare two SDA versions side-by-side | Version comparison view: two columns, delta highlighted |
| Sensitivity analysis requires manual Excel cell editing | Three pre-built scenarios (Base/Bull/Bear) with a single scenario toggle |
| GP/LP waterfall is opaque to co-Sponsor | Waterfall tab within Underwriting: shows Westbridge 70% / Ironbridge 30% GP split and LP tier structure |
| Lender asking for "your underwriting" means re-formatting the SDA | Lender package export: extracts stabilized DSCR, LTV, NOI, and key assumptions into a lender-formatted summary |

---

## Integration hooks (other personas and stages)

- Underwriter Agent runs on OM upload (Sourcing) and produces SDA v1 candidate
- SDA version history persists through all six deal stages; each stage may trigger a new version (LOI terms → v2; DD rent roll finding → v3; closing true-up → v4)
- Capital Raise Agent reads current SDA output to generate LP offering terms
- Lender views a filtered snapshot of the active SDA version (DSCR, LTV, NOI only)
- Exit stage triggers the final SDA run: residual cap rate + hold period → exit price → waterfall distribution

---

## Validation questions for syndicators

1. How many SDA versions do you typically create on a deal from first look to closing?
2. Do you ever share the SDA directly with a lender, or do you reformat? If reformatting, what fields does a lender actually need?
3. Do you run sensitivity scenarios before or after LOI? What are the two or three sensitivity levers you care most about?
4. Who else on your team touches the SDA — your co-GP (Jennifer Holt equivalent), a financial analyst, or just you?
5. When a DD finding changes a key assumption, how do you document the change? Do you want to see what changed from the prior version?
