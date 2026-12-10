---
name: mock-data-real-estate
description: Generate realistic mock data for the prototype — properties, deals, parties, financials, documents. Plausible names, addresses, numbers in industry-normal ranges. Use when seeding MSW handlers, Storybook fixtures, or test scenarios.
---

# mock-data-real-estate

## Philosophy & when to use

A prototype with `name: "Test Property 1"` looks like a tech demo. A prototype with `name: "1247 Brannan St, 28-unit mixed-use"` looks like a product. The difference is roughly 30 seconds of mock-data effort and a HUGE jump in stakeholder reaction.

This skill governs how mock data should look so the prototype feels real on first glance.

**Invoke when:**
- Writing an MSW handler.
- Seeding Storybook with example data.
- Building a screenshot for a stakeholder demo.
- Authoring an example in a PRD or design spec.

## Core rules

1. **Plausible, not real.** Use realistic patterns (street names, deal sizes) but DO NOT use real deal data or real people's names.
2. **Match the domain ranges.** See `domain-real-estate` skill for ranges (cap rate 4–10%, IRR 8–25%, LTV 50–80%).
3. **Variety across the seed.** Don't generate 10 deals that look the same. Mix asset types, sizes, stages, statuses.
4. **Time-realistic dates.** Use 2026 (the current year) for active deals; older for historical context.
5. **Geographic spread.** Mix markets (SF, Austin, Atlanta, etc.) — don't put every deal in one zip code.
6. **Stage distribution.** A realistic pipeline has more in early stages than closing. Roughly: 40% sourcing, 30% LOI, 20% DD, 8% closing, 2% asset-mgmt.

## Naming patterns

### Properties
- Mix of address-named (`"1247 Brannan St"`) and project-named (`"The Hayes"`, `"Atlas Apartments"`)
- Cities: SF Bay, Austin, Atlanta, Denver, Phoenix, Nashville, Raleigh, Salt Lake (mid-market commercial markets)
- Asset types: multifamily (40%), office (15%), industrial (20%), retail (15%), mixed-use (10%)

### People (for parties)
- First name: pull from a diverse mix
- Last name: same
- DO NOT use celebrity names, real public figures, or recognizable company founders
- Email: `{first}.{last}@{firm}.com` — keep firms fake too

### Firm names
- Avoid real firms. Made-up: `"Cascade Capital"`, `"Meridian Brokerage"`, `"Atlas Title"`, `"Pinnacle Lending"`

## Financial number ranges

| Metric | Range | Notes |
|---|---|---|
| Purchase price | $2M – $40M | Mid-market commercial sweet spot |
| Cap rate | 4.5 – 9.5% | Avoid suspiciously round (5.0, 7.0); use 5.2, 6.8, etc. |
| IRR target | 12 – 22% | Investor-side |
| LTV | 55 – 75% | Lender comfort range |
| DSCR | 1.20 – 1.55 | Below 1.20 = lender concern |
| NOI | $150K – $3.5M | Roughly purchase-price × cap-rate |
| EMD | 1 – 3% of purchase price | Customary |

**Avoid round numbers** — `$10,000,000` looks fake; `$10,250,000` looks real.

## Document mock conventions

Documents need: name, stage, file type, uploaded-by, uploaded-at, version.

- **LOIs:** `"LOI - {address} - v{N} - {YYYY-MM-DD}.pdf"`
- **PSAs:** `"Purchase Agreement - {address} - v{N}.pdf"`
- **Title commitments:** `"Title Commitment - {address}.pdf"`
- **Insurance binders:** `"COI - {address} - {carrier}.pdf"`
- **Settlement statements:** `"Settlement Statement (HUD-1) - {address}.pdf"`

Add version churn — most docs have 2–4 versions before closing. The latest version is the relevant one.

## Stage-specific mock states

Each deal mock should be in ONE stage with consistent artifacts:

- **Sourcing:** broker contact, basic property info, no LOI, no docs beyond OM
- **LOI:** signed LOI, EMD held, no DD docs yet
- **DD:** OM, LOI, inspection reports, financials, environmental — varying completeness
- **Closing:** signed PSA, title commitment, insurance, settlement statement
- **Asset mgmt:** post-close docs only; financial reports

A deal at "Closing" shouldn't have a "TBD" inspector — fill the picture in.

## Example seed structure

```ts
// prototype/src/mocks/fixtures/deals.ts
export const mockDeals: Deal[] = [
  {
    id: "deal_01",
    name: "1247 Brannan St",
    asset: "mixed-use",
    address: { street: "1247 Brannan St", city: "San Francisco", state: "CA", zip: "94103" },
    units: 28,
    sqft: 24500,
    purchasePrice: 12_750_000,
    capRate: 0.062,
    irrTarget: 0.165,
    ltv: 0.65,
    dscr: 1.32,
    stage: "dd",
    daysInStage: 18,
    primaryBroker: { name: "Sarah Chen", firm: "Meridian Brokerage" },
    primaryInvestor: { name: "Marcus Reid", firm: "Cascade Capital" },
    // ...
  },
  // 9 more, varied
];
```

## Quality checklist

When generating mock data:

- [ ] Variety: covers all asset types and stages roughly proportional to a real pipeline.
- [ ] No round numbers in financials.
- [ ] All five personas have at least one person mocked across the dataset.
- [ ] Document versions vary (not everything is v1).
- [ ] Dates are recent (within 2026, mostly within 90 days).
- [ ] No real names — even if they "sound generic."
- [ ] Asset names that pass the "would I screenshot this" test.

## Anti-patterns

- ❌ `name: "Test Deal 1"` — kills the demo.
- ❌ Every deal has the same broker — looks fake.
- ❌ Cap rates of 5.0%, 6.0%, 7.0% — too round.
- ❌ "John Doe", "Jane Smith" — placeholder energy.

## Related

- Agent: `qa-tester` (uses for verification fixtures), `frontend-engineer` (seeds MSW handlers).
- Composes with: `domain-real-estate` (ranges), `verify-ui` (uses fixtures during tests).
