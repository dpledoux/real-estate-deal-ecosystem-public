# Real Estate Domain Knowledge

Terms, lifecycle, personas. Auto-loaded context when domain terms appear in queries — prevents hallucination on industry-specific terms.

## Files

| File | What's there |
|---|---|
| [glossary.md](glossary.md) | Term definitions — cap rate, IRR, LTV, NOI, DSCR, EMD, etc. |
| [deal-lifecycle.md](deal-lifecycle.md) | Stages: sourcing → LOI → DD → closing → asset mgmt. What happens, who's involved, artifacts produced. |
| [personas.md](personas.md) | Sponsor/GP, LP Investor, broker, lender, attorney, title — goals, jobs-to-be-done, what each looks at first. Updated 2026-05-24: Sponsor/GP is now first-class persona #1; LP Investor is persona #2. |

## How this connects to the prototype

The six personas in [personas.md](personas.md) are represented in the multi-persona deal hub UI. Sponsor/GP is the primary lens for the vertical-slice prototype. Their JTBD shape what each persona's "home" screen looks like and what data they see by default. Sponsor and LP Investor share one product surface with deep role-gating (see "Sponsor/LP surface architecture decision" in personas.md).

## Owner

`researcher` agent maintains this folder. `product-manager` consults it when scoping features. `designer` references the persona JTBD when laying out per-persona views.
