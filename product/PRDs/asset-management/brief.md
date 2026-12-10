# Stage Brief: Asset Management

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 Asset Management stage build.

---

## Stage summary

Asset Management is the longest stage in the deal lifecycle — typically 3–7 years for a hold-to-sell commercial syndication. At Bridgewater Flats, the hold period runs from closing (December 2025) to target exit (Q4 2030) — five years. The Sponsor (with Jennifer Holt / Ironbridge Realty as co-sponsor and day-to-day operator) must: track NOI performance against the SDA pro forma, monitor the 1.20x DSCR covenant with Berkadia, report quarterly to LPs, issue distributions, and make the exit decision.

This product is NOT the property management system. Yardi and AppFolio handle tenant-level operations (rent collection, maintenance, leases). This product handles deal-level operations: financial performance against pro forma, covenant monitoring, LP communications, and exit readiness assessment.

The Asset Management stage surface is deliberately scoped narrowly for the prototype — we show the structure and the key displays without building a full property management integration. The Yardi integration hook is specced as an API shape, not wired.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Sponsor / GP | Primary | Monitoring NOI vs. pro forma; tracking covenant compliance; reporting to LPs; making distribution decisions; assessing exit timing |
| LP Investor | Primary (via Investor Portal) | Viewing quarterly reports; tracking distributions received; reviewing K-1s; assessing "is the deal performing as promised?" |
| Lender | Secondary | Monitoring covenant compliance (DSCR testing begins Year 2 per loan docs); does NOT see LP data or internal underwriting |
| Broker | N/A | Re-engages only when Sponsor decides to sell (Exit stage) |
| Attorney | N/A | Re-engages only if legal issue arises (tenant dispute, loan amendment, etc.) — not a standard AM activity |
| Title | N/A | Not engaged until Exit |

---

## Key JTBD for this stage

**Sponsor:** "I want to track whether this deal is performing against my underwriting, report to LPs at the cadence we committed to, and know when it's the right time to sell — without having to pull data from Yardi manually every month."

**LP Investor:** "I want to know my investment is performing, when my next distribution is, and whether the deal is on track — without emailing Marcus."

**Lender:** "I want confirmation that the DSCR covenant is being maintained, and I want to catch any covenant pressure early, before it becomes a default conversation."

---

## Artifacts produced / consumed

| Artifact | Direction | Who produces | Who consumes |
|---|---|---|---|
| Monthly/quarterly NOI actuals | Consumed from Yardi (integration hook) | Ironbridge / property manager | Sponsor (vs. pro forma comparison) |
| Quarterly LP performance report | Produced | LP Relations Agent (draft); Sponsor (published) | LP Investor via Investor Portal |
| Annual LP report | Produced | LP Relations Agent (draft); Sponsor (published) | LP Investor via Investor Portal |
| K-1 (Schedule K-1) | Produced annually | CPA / fund administrator | LP Investor via Investor Portal |
| Distribution notices | Produced | Sponsor | LP Investor via Investor Portal |
| Covenant compliance certificate | Produced | Sponsor (or attorney, if loan requires) | Lender (Berkadia) |
| DSCR tracking report | Produced | System (calculated from NOI actuals vs. debt service) | Sponsor, Lender |
| Annual budget | Produced | Ironbridge / property manager → Sponsor reviews | Sponsor |
| SDA update (annual pro forma refresh) | Produced | Sponsor (triggered by annual budget) | Sponsor only |
| Exit readiness assessment | Produced | Sponsor (with SDA exit scenario) | Sponsor, LPs (summary) |

---

## Key metrics displayed (Asset Management tab)

These are the fields a Sponsor looks at first in the AM view — modeled on the SDA's asset management outputs and standard syndicator mental models:

| Metric | Bridgewater Flats value | Frequency |
|---|---|---|
| Current period NOI | Monthly actual vs. SDA pro forma | Monthly |
| DSCR (trailing 12 months) | 1.14x (as-is, Year 1); target 1.38x stabilized | Monthly (covenant tests begin Year 2) |
| Occupancy | 94% as-is; target 96%+ post-reno | Monthly |
| Average rent per unit | $875 as-is; target $1,025 per renovated unit | Monthly |
| Renovation units completed | 0 of 60 at close; target ~20/year | Monthly |
| Distributions paid to LPs | Cumulative; next distribution date and amount | Per distribution cycle |
| LP preferred return coverage | 6% annually ($150K/year across $2.5M LP equity) | Quarterly |
| Days to target exit | Dynamic countdown to Q4 2030 | Real-time |

---

## AI agents involved

**LP Relations Agent** (primary agent for this stage)
- Input: Monthly/quarterly NOI actuals (from Yardi integration hook or manual Sponsor entry); SDA pro forma for comparison; prior LP reports
- Output: Draft quarterly LP performance report (narrative summary + key metrics table); flagged variances from pro forma
- Boundary: Sponsor reviews draft, edits, and publishes to Investor Portal. Agent does not post directly.
- Cadence: Triggered quarterly; Sponsor can run ad hoc for interim updates

**No automated covenant alert agent in prototype v1.** DSCR is displayed; if it falls below 1.20x, the field turns red. An automated lender notification is a future feature.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| Monthly Yardi export → manual Excel analysis → LP report takes 4+ hours per quarter | LP Relations Agent drafts the quarterly narrative from performance data; Sponsor edits + publishes in under 30 minutes (target) |
| "Is our DSCR OK?" — answered by manually calculating from Yardi output | DSCR calculated automatically from NOI actuals vs. known debt service ($440,400/year); displayed on AM dashboard |
| LPs call for distribution status | LP Investor sees distribution status and history in Investor Portal; Sponsor is not the first call |
| LP quarterly reports sent as PDF attachments to individual emails | Investor Portal hosts the report; LP receives a notification; can view in portal without downloading |
| Exit timing decision is ad hoc and not connected to underwriting | Exit readiness panel: shows current SDA exit scenarios at varying exit cap rates; compares actual NOI to pro forma to signal "on track" or "behind" |

---

## Integration hooks (other personas and stages)

- Yardi / AppFolio integration hook: NOI actuals pulled via API (specced, not wired in prototype; MSW-mocked with Bridgewater Flats realistic monthly numbers)
- LP Relations Agent output published to Investor Portal: LP Investor sees the report within their portal session
- K-1 uploaded annually → LP Investor downloads from Investor Portal
- DSCR covenant check → Lender sees the DSCR metric on their filtered view; covenant alert triggers a task for Sponsor if DSCR drops below 1.20x
- Exit readiness assessment → triggers transition to Exit stage when Sponsor marks "decision to sell"
- Capital Raise surface closes after all LP equity is funded; reopens only if Sponsor pursues a follow-on capital raise (refinance scenario)

---

## Prototype scope note

For the prototype, we display three months of mock NOI actuals (Q1 2026) from the Bridgewater Flats fixture. The Yardi integration is shown as a connected data source with a "Last synced: [date]" indicator — but it is MSW-mocked. The goal is to show the display format and LP report flow, not a live Yardi integration.

---

## Validation questions for syndicators

1. How often do you report to your LPs — monthly, quarterly, or annually? Does the cadence differ by LP (institutional LPs get monthly; individual LPs get quarterly)?
2. How do you produce LP reports today — do you write them manually, use a template, or delegate to your co-GP / property manager?
3. Do your LPs call you or email you for updates between reports? How much of your time does LP communication take in asset management?
4. What does your lender actually require for covenant reporting — a formal certificate signed by you, or just proof of DSCR calculation?
5. How do you make the exit decision — is it purely market-timing, or do you have a specific performance threshold that triggers the sale process?
