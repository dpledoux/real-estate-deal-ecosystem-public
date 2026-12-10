---
name: domain-real-estate
description: Reference for real estate deal terminology and lifecycle. Auto-invoked when the conversation involves terms like cap rate, IRR, LOI, DD, closing, NOI, DSCR, EMD, etc. Reduces hallucination on industry-specific terms and ensures consistent usage across artifacts.
---

# domain-real-estate

## Philosophy & when to use

Real estate is a domain with precise, industry-standard terms. Misusing "cap rate" in a PRD signals to a domain expert that the team doesn't know what they're talking about. Worse, a feature can ship with subtly wrong math because the agent confused two similar metrics (e.g., IRR vs. cash-on-cash).

This skill is the canonical reference. Any agent doing domain-adjacent work (PM scoping, designer labeling fields, FE engineer building underwriting math) should consult it.

**Invoke when:**
- The conversation introduces any term from the glossary list.
- Designing a form, field, or table column that uses domain-specific values.
- Generating mock data (so values are plausible).
- Validating that a feature description matches how the domain actually works.

## Authoritative content

Lives in `docs/domain/`:

- **[glossary.md](../../docs/domain/glossary.md)** — term definitions with formulas
- **[deal-lifecycle.md](../../docs/domain/deal-lifecycle.md)** — stages, gating, artifacts
- **[personas.md](../../docs/domain/personas.md)** — the five personas, their JTBD

When this skill is invoked, the agent should READ those files (don't summarize them inline here — they live there as the source of truth).

## When to update the source

- A new term appears in a customer call that isn't in the glossary → add it.
- A persona's JTBD shifts based on user research → update personas.md.
- The deal lifecycle gains a stage or splits one → update deal-lifecycle.md.

Updates to these files require the `researcher` agent to confirm the new info against an external source (industry reference, customer quote) — they're authoritative, not opinion.

## Term consistency rules

Across all artifacts (PRDs, RFCs, schemas, code), use these forms:

| Use | Don't use |
|---|---|
| `capRate` (camelCase) in code | `cap_rate`, `caprate`, `CapRate` |
| "Cap rate" (sentence case) in prose | "CAP rate", "Cap Rate" |
| "DD" or "Due Diligence" (first reference spelled out) | "due dil", "diligence" alone |
| "EMD" (Earnest Money Deposit) | "earnest", "deposit" |
| "LOI" (Letter of Intent) | "letter" alone, "offer" |
| `IRR` in code; "IRR" in prose | "internal rate of return" past first mention |

## Persona naming consistency

Always:
- `investor`, `broker`, `lender`, `attorney`, `title` — lowercase in code (PersonaId)
- "Investor", "Broker", "Lender", "Attorney", "Title" — capitalized in prose
- NEVER "buyer", "seller", "agent" — those are deal-side terms, not persona types

## Money & numbers

- Currency: USD only for now. Format `$1,250,000` (or `$1.25M` in compact UI). Never `1250000` raw.
- Percentages: 1 decimal place in UI (`7.2%`), 4 decimals in calculations (`0.0721`).
- Cap rates: typically 4–10% range. Outside that = data error suspicion.
- IRR: typically 8–25%. Outside = check.
- LTV: 50–80% typical; >80% rare in commercial.

These ranges should drive Zod validation defaults and mock-data ranges.

## Worked example: using this in a PRD

When writing a PRD that introduces a new metric field:

```markdown
## Data
The investor view shows **cap rate**, **IRR (5-year)**, and **DSCR** per deal.

- **Cap rate** is computed as NOI / purchase price; displayed to 1 decimal.
  Formula and rationale: see [glossary.md → Cap rate](../../docs/domain/glossary.md#cap-rate).
- **IRR** uses a 5-year hold assumption. Configurable in Phase 2.
- **DSCR** is computed from underwriting inputs (NOI / annual debt service).
  Critical for the lender view — see [personas.md → Lender](../../docs/domain/personas.md#lender).
```

The agent should INLINE links to the glossary, not redefine the terms.

## Quality checklist

When using this skill:

- [ ] Read `glossary.md` for any term you're unsure about — don't guess.
- [ ] Use the canonical form (per the "Term consistency rules" table).
- [ ] When introducing a new term to the system, add to `glossary.md` BEFORE using it elsewhere.
- [ ] Validate numeric ranges against the typical ranges before generating mock data.

## Anti-patterns

- ❌ Using "cap rate" and "yield" interchangeably (they're not).
- ❌ Generating mock data with a cap rate of 18% (implausible — would signal data error).
- ❌ Conflating "investor" and "buyer" — different things in this product.

## Related

- Agent: `researcher` maintains; everyone consults.
- Composes with: `prd-writer`, `mock-data-real-estate`, `persona-empathy`.
- Source files: `docs/domain/glossary.md`, `docs/domain/deal-lifecycle.md`, `docs/domain/personas.md`.
