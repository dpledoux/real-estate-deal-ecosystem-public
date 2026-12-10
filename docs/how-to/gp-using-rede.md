# How to use REDE as a GP / sponsor

**Audience:** a deal sponsor (general partner) who wants to run a deal through the Real Estate Deal Ecosystem.
**Diátaxis type:** How-to (goal-oriented). For *what each role means* see [reference/personas.md](../reference/personas.md); for *what the lifecycle stages are* see [domain/deal-lifecycle.md](../domain/deal-lifecycle.md).

> **Prototype honesty.** REDE is an interactive prototype today: the backend is mocked (MSW), data is the canonical **Bridgewater Flats** deal, and instead of logging in as different accounts you switch roles with the in-app **persona switcher**. There is no real auth, persistence, or document upload yet. This guide is the as-built walkthrough — it says what works now and flags what is simulated.

## Before you start

- Run the app: `npm run dev` in `prototype/`, then open the printed local URL.
- You land on the **Portfolio Dashboard** — the sponsor's pipeline home (deal count, stage, capital-raise progress at a glance).

## 1. Open the deal

1. From the Portfolio Dashboard, open **Bridgewater Flats** (the seeded deal; currently in the **Due Diligence** stage).
2. You arrive at the **Deal page**. The header shows the **deal summary card** (name, address, status, KPIs, parties) and a **stage indicator** for the lifecycle: Sourcing → LOI → Underwriting → Due Diligence → Closing → Capital Raise → AM + Exit.

## 2. Put on the sponsor lens

1. In the deal header, use the **persona switcher** to select **Sponsor** (the GP lens).
2. As sponsor you get the **full deal**: every stage tab, the underwriting model, and the capital-raise ledger. This is the widest visibility of any role — every other persona sees a subset.

## 3. Work the deal stage by stage

Use the stage tabs across the top of the deal. As a GP you own all of them:

| Tab | What you do here as GP |
|---|---|
| **Sourcing** / **LOI** | Track the property and the live letter(s) of intent and their expirations. |
| **Underwriting** | Review the SDA underwriting model and the key return metrics (IRR, equity multiple, cash-on-cash, DSCR). Underwriting is continuous — the model updates from first look through closing. |
| **Due Diligence** | Work the DD checklist and blocking items (where Bridgewater Flats sits now). |
| **Capital Raise** | Read the LP commitment ledger — targeted vs. committed equity, soft-circled vs. hard-committed, the capital-call schedule. |
| **Closing** | Track the attorney checklist, lender funding conditions, and title-clear status. |
| **AM + Exit** | Monitor performance post-close. |

## 4. Confirm what your partners can and can't see

The GP controls a shared deal where each partner sees only their slice. To sanity-check that, switch the persona and watch the deal change:

1. Switch to **LP** — the underwriting model and other LPs' commitments **disappear**; an LP sees only their own commitment, their party row, and the offering. (LP isolation is enforced, not cosmetic.)
2. Switch to **Lender** — they see lender-underwriting versions of the model only, never the equity-raise target or the LP ledger.
3. Switch to **Broker / Attorney / Title** — each sees the documents and tasks shared with their role and never the underwriting model or the capital raise.
4. Switch back to **Sponsor** to restore the full view.

> This visibility is enforced in one place — `projectDeal(deal, viewer)`. Components never decide what to hide; they render exactly what the projection returns. The full matrix is the [persona-visibility contract](../../prototype/documentation/permissions.md).

## 5. Read what the AI teammates did

AI teammate actions appear inline on the deal. As GP you see all of them; a partner only sees an AI action if they can also see the document it produced (derived data follows its source).

## What you cannot do yet (and where it's going)

- **No real accounts** — roles are simulated via the persona switcher; real auth + server-enforced visibility is the production step (today `projectDeal` runs client-side; in production it must run server-side).
- **No persistence / document upload** — data resets to the Bridgewater Flats fixture.
- **One seeded deal** — the pipeline shows the canonical deal, not your own.

When those land, this guide is updated by the documentation factory step (a docs PR, verify-only) — see [how-to/running-the-factory.md](running-the-factory.md).
