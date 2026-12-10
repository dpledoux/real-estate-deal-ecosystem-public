# Reference: personas → code roles

**Diátaxis type:** Reference (look-up, no narrative). The deep, canonical persona profiles (JTBD, friction, where they spend time) live in [domain/personas.md](../domain/personas.md); the enforced visibility matrix lives in the [persona-visibility contract](../../prototype/documentation/permissions.md). This page is the short mapping between the three places personas are named.

## The mapping

| Product persona (`project-profile.yaml`) | Code role(s) (`schemas/Role.ts`) | One-line visibility | Canonical profile |
|---|---|---|---|
| **investor** | `sponsor` **and** `lp` | The product "investor" is two code roles. | — |
| └ Sponsor / GP | `sponsor` | Sees the **full deal** — underwriting model, capital-raise ledger, all parties, integrations. | [domain/personas.md → Sponsor/GP](../domain/personas.md) |
| └ LP investor | `lp` | Sees **only their own** commitment + party row + the offering; isolated from other LPs. | [domain/personas.md → LP Investor](../domain/personas.md) |
| **broker** | `broker` | Deal/pipeline + shared docs/tasks; never the underwriting model or capital raise. | [domain/personas.md → Broker](../domain/personas.md) |
| **lender** | `lender` | Lender-underwriting versions of the model only; never the equity-raise target or LP ledger. | [domain/personas.md → Lender](../domain/personas.md) |
| **attorney** | `attorney` | Closing docs + checklist; never underwriting or capital raise. | [domain/personas.md → Attorney](../domain/personas.md) |
| **title** | `title` | Closing-stage docs + items only. | [domain/personas.md → Title](../domain/personas.md) |

## Why two naming systems

- **`project-profile.yaml`** lists the five **product** personas the factory's generic agents scope against (`investor, broker, lender, attorney, title`).
- **`schemas/Role.ts`** defines the six **code** roles the projection enforces (`sponsor, lp, broker, lender, attorney, title`) — the product "investor" splits into `sponsor` + `lp` because they have very different visibility.

## The one enforcement surface

A `viewer` is `{ role, partyId }`. All persona visibility flows through **`prototype/src/lib/projectDeal.ts`** (and the per-stage `projectDealFor*.ts`). Components never branch on `viewer.role`; they render what the projection returns. A new surface that reads the raw `Deal` instead of a projection is a Critical persona-visibility risk. The full resource-by-role matrix and the load-bearing invariants (LP isolation, underwriting confidentiality, equity-raise confidentiality) are in [permissions.md](../../prototype/documentation/permissions.md).
