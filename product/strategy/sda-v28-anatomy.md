# SDA v2.8 Anatomy

**Researched:** 2026-05-24
**Researcher:** researcher agent (Phase 1b, vertical-slice prototype plan)
**Confidence:** High on industry-standard structure; medium on v2.8-specific details (no file access; see caveat below)

---

## Overview

The SDA ("Syndicated Deal Analyzer") is Michael Blank's proprietary Excel underwriting model for apartment building syndications, sold at syndicateddealanalyzer.com for $249 (one-time, as of 2025-Q1). It is the most widely used syndication-specific underwriting tool in the U.S. mid-market apartment space, with documented use across BiggerPockets communities, training programs, and mastermind groups.

The model's defining characteristic is that it underwrites a deal from both the sponsor (GP) and investor (LP) perspectives simultaneously — most generic proforma tools only do property-level underwriting. It produces the 5-year and 10-year return profiles investors expect to see in a deal package, and generates a presentation-ready investor summary alongside the calculation engine.

The version numbering "v2.8" is this user's internal versioning on their personal copy. Publicly documented versions include v1.02 (archived on Michael Blank's site circa 2014). The public product at syndicateddealanalyzer.com does not publish a version history. "v2.8" most likely reflects the user's own customizations and iteration history layered on top of the purchased base model — which is a common pattern since the model ships with transparent, editable formulas.

**Caveat:** No SDA file was found in this repository. The anatomy below is reconstructed from: (1) publicly documented SDA features (syndicateddealanalyzer.com, gotranscript transcript of SDA walkthrough video), (2) industry-standard multifamily syndication proforma structure (Tactica RES, Adventures in CRE Ai1 model), and (3) domain knowledge of how syndicators use these tools. The user should validate section-by-section against their actual file.

---

## Sheet structure

### Input sheets

| Tab name (typical) | What it contains |
|---|---|
| **Summary / Deal Details** | Master control panel. Purchase price, unit count, hold period, closing cost assumptions, acquisition fees. The "quick and dirty" entry point for the 10-minute analysis. |
| **Property Info** | Physical property data: address, property type, year built, unit mix (studio / 1BR / 2BR / 3BR counts and square footage). |
| **Income / Rent Roll** | Per-unit-type: current rent, market rent, gross potential rent (GPR). Vacancy rate, bad debt, concessions. Ancillary income (laundry, parking, pet fees, RUBS). |
| **Expenses / T-12** | Operating expenses line by line: taxes, insurance, management fee (% of EGI), maintenance, utilities, payroll, admin, marketing, reserves. Historical T-12 comparison column alongside pro forma year-1 column. |
| **Financing** | Loan 1 (senior debt): loan amount or LTV %, interest rate, amortization (years), interest-only period (months). Optional Loan 2 (bridge or mezzanine). |
| **Assumptions** | Growth rates and exit parameters: rent growth % per year, expense growth % per year, vacancy assumption, exit cap rate, hold period selector, renovation capex budget (value-add builds). |
| **Investor / Deal Structure** | Equity split: total equity raise, GP contribution %, LP contribution %. Preferred return %, promote/carried interest %, acquisition fee, asset management fee, disposition fee. |

### Calculation sheets

| Tab name (typical) | What it calculates |
|---|---|
| **P&L Projections / Proforma** | Year-by-year (10-year) income statement: GPR → EGI → NOI → cash flow before debt service → cash flow after debt service. |
| **Loan Amortization** | Amortization schedule for Loan 1 (and Loan 2 if present): principal balance, interest expense, principal payment, year-end balance, DSCR by year. |
| **Sales / Reversion** | Year 5 and Year 10 exit calculations: projected NOI at exit year × (1 / exit cap rate) = gross sale price → net sale proceeds after selling costs → equity returned to partnership. |
| **Waterfall / Returns** | Distribution waterfall: (1) return of LP capital, (2) preferred return to LP, (3) GP catch-up, (4) residual split by promote %. Produces LP IRR, GP IRR, LP equity multiple, GP equity multiple. |

### Output / Dashboard sheets

| Tab name (typical) | What it shows |
|---|---|
| **Deal Summary** | One-page view of all key metrics: purchase price, units, cap rate, NOI, LTV, DSCR, cash-on-cash (Year 1), IRR (5-yr and 10-yr), equity multiple (5-yr and 10-yr), equity raise, GP returns, LP returns. |
| **Scenarios** | Side-by-side: broker's stated numbers (OM) vs. underwriter's adjusted numbers. Identifies gap. |
| **Investor Package** | Presentation-ready output formatted for sending to prospective LPs. Includes deal highlights, return projections, team/sponsor section (editable). |

---

## Key inputs (with typical ranges)

| Input | Unit | Typical range / notes |
|---|---|---|
| Purchase price | $ | $1M–$20M mid-market; $2M–$8M sweet spot for syndicators using this model |
| Unit count | integer | 8–200 units; SDA most commonly used for 20–100 units |
| Current rent per unit | $/month | $700–$2,000 depending on market; entered by unit type |
| Market / pro forma rent | $/month | Target post-renovation rent; drives value-add thesis |
| Vacancy rate | % | 5–10% total economic vacancy |
| Expense ratio | % of EGI | 35–55% typical multifamily; higher for older assets |
| Management fee | % of EGI | 6–10% |
| Reserves | $/unit/year | $200–$400 |
| LTV (Loan-to-Value) | % | 65–75% agency; 70–80% bridge |
| Interest rate | % | 4.5–7.5% depending on debt type and market cycle |
| Amortization | years | 25–30 years (agency); interest-only common for bridge |
| Interest-only period | months | 0–36 months |
| Hold period | years | 5 or 10 (model outputs both; user picks one as primary) |
| Exit cap rate | % | Typically acquisition cap rate + 25–75 bps |
| Rent growth rate | %/year | 2–4% stabilized; 5–8% during value-add lease-up |
| Expense growth rate | %/year | 2–3% |
| Renovation capex | $/unit | $3,000–$30,000/unit for value-add |
| GP equity contribution | % | 5–20% of total equity raise |
| Preferred return | % | 6–8% |
| Promote / carried interest | % | 20–30% of profits above pref |
| Acquisition fee | % | 1–3% of purchase price |
| Asset management fee | % | 1–2% of EGI annually |
| Disposition fee | % | 0.5–1.5% of sale price |

---

## Key outputs (the metrics that matter)

| Metric | Formula | Target threshold |
|---|---|---|
| Cap rate (acquisition) | NOI (Year 1) / Purchase Price | 5–7% multifamily |
| Cash-on-Cash (Year 1) | Annual cash flow after debt service / Total equity invested | 6–10% target |
| DSCR | NOI / Annual debt service | Must exceed 1.20–1.25 for lender |
| LTV | Loan amount / Property value | Must stay under lender limit (typically 75%) |
| Leveraged IRR (5-yr) | IRR of levered cash flows over 5-year hold | 12–18% value-add target |
| Leveraged IRR (10-yr) | IRR of levered cash flows over 10-year hold | 10–15% |
| Equity Multiple (5-yr) | Total distributions / Total equity invested | 1.5–2.0x target at 5 years |
| Equity Multiple (10-yr) | Total distributions / Total equity invested | 2.0–3.0x target at 10 years |
| LP IRR | IRR of LP cash flows (after waterfall) | Presented in investor package |
| GP IRR | IRR of GP cash flows (including fees + promote) | Usually higher than LP IRR |
| LP Equity Multiple | LP total cash returned / LP equity invested | Presented to LPs |
| Yield on cost | Stabilized NOI / Total cost | Compared vs. market cap rate |
| NOI growth (Year 1 vs. Year 5) | Proforma NOI progression | Validates value-add thesis |

---

## Toggleable assumptions (sensitivity drivers)

These are the cells/inputs a syndicator changes to stress-test a deal. In the SDA, they are typically colored (blue or orange) to distinguish user-input cells from formula cells.

| Assumption | Toggle type | Sensitivity direction |
|---|---|---|
| **Exit cap rate** | Single cell | Most impactful lever. +50 bps = significant IRR drop. |
| **Rent growth rate** | Single % applied to all years 2+ | Optimistic vs. conservative scenarios. |
| **Expense growth rate** | Single % applied to all years 2+ | Usually less sensitive than rent growth. |
| **Vacancy rate** | Single % (or by year) | Stress test for lease-up risk. |
| **Hold period** | Selector (5 vs. 10 years) | Model pre-calculates both; user picks the presentation year. |
| **Interest rate** | Single cell (Loan 1 rate) | Rate sensitivity: key in rising-rate environments. |
| **LTV** | Single cell | Drives equity raise size and DSCR headroom. |
| **Interest-only period** | Months input | Extends IO → more early cash-on-cash, less amortization. |
| **Renovation capex per unit** | $/unit | Value-add builds: drives yield-on-cost math. |
| **Rent premium (pro forma vs. current)** | $/unit/month | How much rent lift the renovation justifies. |
| **Preferred return %** | Single cell | Affects LP vs. GP return split. |
| **Promote %** | Single cell | GP upside. |
| **Acquisition fee %** | Single cell | GP day-1 income; affects LP returns and equity raise size. |

### Sensitivity analysis approach

The SDA does not ship with an automated sensitivity table (unlike more advanced models like Adventures in CRE Ai1 or Tactica RES which have dedicated sensitivity tabs). Sensitivity is done manually: the user changes one assumption, reads the output metrics, then restores the value. Some users add their own sensitivity tables in a separate tab.

---

## UX model / workflow

The SDA is designed for a **10-minute analysis** workflow — fast enough to screen deals at sourcing, before doing deep underwriting in DD.

**Typical use pattern:**

1. **Receive broker OM.** Extract: asking price, unit count/mix, current rents, T-12 operating statement, property details.
2. **Enter property data.** Fill the Summary/Deal Details and Property Info tabs. 5 minutes.
3. **Enter income.** Paste current rents by unit type. Enter market rents (pro forma target). Set vacancy assumption. 3 minutes.
4. **Enter expenses.** Use T-12 as starting point. Apply any adjustments (management fee normalization, adding reserves the seller omitted). 2 minutes.
5. **Enter financing.** LTV, rate, amortization, IO period. The model auto-calculates loan amount, annual debt service, DSCR, LTV. 1 minute.
6. **Read the Deal Summary.** Instant readout of cap rate, cash-on-cash, IRR, equity multiple, DSCR. Pass/fail decision: does this hit the return thresholds?
7. **Stress-test.** Toggle exit cap rate up. Toggle rent growth down. Re-read IRR. "How bad does it have to get before the deal breaks?"
8. **Adjust purchase price.** If the deal doesn't work at asking, the model allows back-solving: "what price would make this deal work?" — the syndicator uses this as the basis for a counter-offer.
9. **Generate investor package.** If the deal passes internal screening, export the Investor Package tab for LP conversations.
10. **Archive the file.** One .xlsx file per deal, named by property address + analysis date.

**Color convention (standard):**
- Blue/orange cells = user inputs (safe to edit)
- Black cells = calculated formulas (do not edit)
- Deal Summary tab = read-only dashboard, auto-populated

---

## Integration points

Based on research and standard syndicator workflow (as of 2026-Q1):

| Integration | Status | Notes |
|---|---|---|
| **Broker OM / rent roll** | Manual re-entry | No automated import. Syndicator reads OM PDF and manually enters values. Primary data entry pain point. |
| **Lender term sheets** | Manual re-entry | Lender sends term sheet via email or PDF; syndicator manually enters rate, LTV, amortization into Financing tab. |
| **Yardi / AppFolio** | None | Asset management systems are post-close; SDA is pre-close underwriting only. No handoff. |
| **Juniper Square** | None | Investor reporting platform used post-close. SDA output is not directly imported; syndicators manually reproduce projections in Juniper Square. |
| **CoStar / Reonomy** | None | Market rent comparables sourced externally, manually entered as pro forma rent. |
| **Export / sharing** | .xlsx email | Model is shared as an Excel file via email. No cloud collaboration or version control. |

---

## What the Underwriter Agent needs to know

For the Underwriter Agent (P8c in the vertical-slice plan) to normalize a broker's OM into the SDA model structure, it needs to:

**Extract from the OM:**
- Asking price
- Unit count and unit mix (studio / 1BR / 2BR counts and sq ft)
- Current in-place rents by unit type
- T-12 operating statement (line-by-line income and expenses)
- Property details (address, year built, property type)
- Any stated vacancy or occupancy rate

**Calculate or derive:**
- GPR = sum(units × current rent × 12)
- Economic vacancy = (GPR - stated EGI) / GPR
- NOI = stated EGI - operating expenses (excluding debt service)
- Acquisition cap rate = NOI / asking price
- Implied DSCR at typical financing (to flag if deal is financeable)
- Gap between broker's stated NOI and underwriter's normalized NOI (expense adds: management fee, reserves)

**Let the user toggle (do not hard-code):**
- Exit cap rate (default: acquisition cap rate + 50 bps)
- Rent growth rate (default: 3%)
- Expense growth rate (default: 2.5%)
- Vacancy rate (default: 7%)
- Hold period (default: 5 years, show 10-year alongside)
- LTV (default: 70%)
- Interest rate (default: current market rate, surfaced as a prompt)
- Amortization (default: 30 years)
- IO period (default: 0 months)
- Preferred return (default: 7%)
- Promote (default: 20%)

**Output to the deal hub:**
- Cap rate
- Year 1 cash-on-cash
- DSCR (Year 1 and trough year)
- 5-year IRR (LP and GP)
- 5-year equity multiple (LP)
- Equity raise required
- Max supportable purchase price (back-solved to meet IRR threshold)

---

## Open questions for user validation

The following should be confirmed against the user's actual SDA v2.8 file before treating as canonical:

1. Does v2.8 have a dedicated Scenarios tab for OM-vs-underwriter comparison, or is that done on the Summary?
2. Is the waterfall a simple GP/LP split, or does it include IRR hurdle tiers (e.g., 8% pref, then 70/30, then 80/20 above 15% IRR)?
3. Does v2.8 model a renovation timeline with a lease-up period, or is it a single-year "as-is to stabilized" jump?
4. Is interest-only period modeled by month, or just as a flag?
5. Does the model include an asset management fee charged to the property (vs. to LP distributions)?
6. Is there a sensitivity table tab, or is sensitivity done by manual toggle-and-read?
7. What is the unit cap (does v2.8 support 200+ units, or is it capped at smaller deals)?

---

## Sources

- [Syndicated Deal Analyzer — syndicateddealanalyzer.com](https://www.syndicateddealanalyzer.com/) — product page, pricing, feature list (as of 2025-Q1)
- [GoTranscript — SDA Walkthrough Transcript](https://gotranscript.com/public/efficient-apartment-deal-analysis-customizable-spreadsheet-for-investors) — tab names, inputs, outputs from an SDA training video transcript
- [Tactica RES — Ultimate Guide to Multifamily Value-Add Underwriting](https://www.tacticares.com/blog-feed/the-ultimate-guide-to-multifamily-value-add-underwriting) — industry-standard 9-tab sheet structure; input taxonomy
- [Tactica RES — Multifamily Apartment Proforma Excel Template](https://www.tacticares.com/blog-feed/multifamily-apartment-proforma-excel-template) — input/output detail, toggle patterns
- [Adventures in CRE — All-in-One Underwriting Model](https://www.adventuresincre.com/all-in-one-underwriting-model-for-real-estate-development-and-acquisition/) — industry reference for advanced model structure; IRR/equity multiple outputs
- [SmartHelping — Apartment Building / Multi-Family Underwriting Model](https://www.smarthelping.com/2023/04/apartment-building-self-storage-multi.html) — waterfall structure, GP/LP mechanics
- [Michael Blank — SDA Product Page (redirects to syndicateddealanalyzer.com)](https://themichaelblank.com/syndicated-deal-analyzer/)
- [BiggerPockets — Syndicated Deal Analyzer discussion](https://www.biggerpockets.com/forums/432/topics/677193-syndicated-deal-analyzer) — practitioner user feedback
- [Achieve Investment Group — Mastering RE Syndication with the SDA](https://achieveinvestmentgroup.com/mastering-real-estate-syndication-with-the-syndicated-deal-analyzer/) — workflow description
