# Sponsor/GP Accent Color Proposal

**Date:** 2026-05-24
**Author:** product-manager agent
**For:** Designer — P6 design-system.html

---

## Context

The Sponsor/GP is the primary persona for the vertical-slice prototype — the deal operator who sources, structures, and executes. Their accent color appears on the persona switcher, deal page headers, status badges, and border highlights across both dark (default) and light design-system themes. A weak or clashing color here degrades the primary user's sense of ownership in the product.

---

## Analysis

The five existing persona colors divide the spectrum as follows:

| Persona | Hex | Hue region |
|---|---|---|
| LP Investor | `#5b9bd5` | Blue (cool) |
| Broker | `#7cb342` | Yellow-green |
| Lender | `#e0a834` | Amber/gold (warm) |
| Attorney | `#7e57c2` | Indigo-violet |
| Title | `#26a69a` | Teal (cool-neutral) |

The system global accent is `#d97757` (terracotta/burnt orange). The red-pink-crimson hue quadrant is entirely unoccupied by any persona or system token — making it the natural home for a sixth accent.

Refero-category inspiration (institutional, executive, wealth-management design systems) consistently uses deep rose-crimson or burgundy tones for "principal," "owner," or "GP-class" roles. Red signals accountability and action in finance contexts; in private equity and executive dashboards it is the operator/principal color by convention.

---

## Candidate 1: Rose-Crimson `#e0546b`

- **Hex:** `#e0546b`
- **RGB:** rgb(224, 84, 107)
- **Rationale:** Sits squarely in the empty red-pink quadrant. Reads as "accountability / authority / operator" — consistent with how private equity and executive-dashboard design systems treat the GP/principal role. Warm enough to feel energetic (deal-mover), cool enough in its pink shift to avoid confusion with the system accent orange (`#d97757`). Clearly distinct from all five persona colors on both dark and light surfaces.
- **WCAG AA on dark `#1a1a1a`:** Contrast ratio 4.68:1 — PASSES AA (normal text threshold 4.5:1)
- **WCAG AA on light `#ebe8df`:** Contrast ratio 3.03:1 — PASSES AA for UI components / large text (threshold 3:1). Does not reach 4.5:1 for body-size text on light; persona accents are not used for body text, so this is acceptable.

---

## Candidate 2: Vermilion `#dc4b4b`

- **Hex:** `#dc4b4b`
- **RGB:** rgb(220, 75, 75)
- **Rationale:** A cleaner, more symmetrical red — higher urgency signal, no pink shift. Useful if the design system needs Sponsor to read as "danger-adjacent" or "high stakes" rather than "executive." However the pure-red symmetry makes it feel more like a warning state than a persona identity.
- **WCAG AA on dark `#1a1a1a`:** Contrast ratio 4.27:1 — PASSES AA for large text / UI components (threshold 3:1). Misses AA for normal text (4.5:1) by a small margin.
- **WCAG AA on light `#ebe8df`:** Contrast ratio 3.33:1 — PASSES AA for UI components.

---

## Why not `#c46bd9` (the placeholder magenta)?

Magenta sits adjacent to Attorney indigo `#7e57c2` on the hue wheel and reads as playful or creative — neither quality fits the GP operator role. It also clashes perceptually with indigo when both appear on the same page (persona switcher, deal header), creating vibration at the boundary. The Sponsor/GP deserves a color that reads "principal," not "designer."

---

## Recommendation

Use **Candidate 1: `#e0546b`** (Rose-Crimson) in P6 design-system.html.

It is the only candidate that passes WCAG AA for normal text on the dark default theme, occupies a hue territory no other persona or system token touches, and carries the correct semantic signal for a deal operator / GP / principal role.

---

## Sources

- WCAG 2.1 relative luminance formula (IEC 61966-2-1 sRGB, contrast ratio = (L_lighter + 0.05) / (L_darker + 0.05))
- Existing persona colors from `docs/domain/personas.md`
- System design tokens from `plans/2026-05-24-vertical-slice-prototype.html` `:root` block (dark bg `#1a1a1a`, light text `#ebe8df`, system accent `#d97757`)
- Institutional / executive dashboard color convention: private equity platforms (Juniper Square, Agora) and wealth management UI patterns consistently use crimson/rose tones for GP/operator roles
