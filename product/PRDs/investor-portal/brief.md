# Stage Brief: Investor Portal (Parallel Surface)

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 Investor Portal surface build.

---

## Stage summary

The Investor Portal is the LP Investor's primary product surface. It is active from LP commitment through final K-1 distribution after exit — a timeline that spans from capital raise (LOI–Closing) through the entire hold period (5 years) and post-exit settlement (Q1 2031 for Bridgewater Flats).

The Investor Portal is NOT the deal room. LPs do not see the Sponsor's underwriting, the DD checklist, the closing checklist, or other LPs' commitment amounts. The portal answers one question for the LP: "How is my investment doing?"

The Sponsor has admin access to the portal to post updates, issue capital calls, upload K-1s, and process distributions. The LP has read-only access to their own data.

For the prototype, the LP view is demonstrated via Sponsor role-switch ("View as LP: Ridgemont Capital LLC"), not via a real LP authentication session.

---

## Primary personas

| Persona | Role | What they do in the Investor Portal |
|---|---|---|
| LP Investor | Primary | Reviews offering; signs subscription; tracks commitment status; receives and reviews quarterly reports; tracks distributions; downloads K-1s |
| Sponsor / GP | Admin (primary on admin controls) | Posts LP updates; issues capital calls; processes distributions; uploads K-1s; manages LP access and notification preferences |
| Broker | N/A | No access to Investor Portal |
| Lender | N/A | No access to Investor Portal |
| Attorney | N/A | No access to Investor Portal (may review PPM or subscription agreement in their vault access, but that's document vault, not the portal) |
| Title | N/A | No access to Investor Portal |

---

## Key JTBD for this surface

**LP Investor:** "I want to see my investment — what I committed, what I've received, what's coming — without emailing Marcus."

**Sponsor (admin):** "I want to issue a capital call, post a quarterly update, and upload K-1s in under 10 minutes — without logging into three different systems."

---

## LP-visible content (Bridgewater Flats, Ridgemont Capital LLC view)

| Section | Content | Ridgemont Capital example |
|---|---|---|
| My investment summary | Committed amount, funded amount, current status | $150,000 committed; $150,000 funded; Active |
| Deal overview | Property name, address, Sponsor name, deal stage | Bridgewater Flats, OKC; Westbridge Capital Partners; Asset Management |
| Offering terms | IRR target, equity multiple, preferred return, promote | 14–17% IRR; 1.80–2.00x equity multiple; 6% preferred; 20% promote |
| Capital call history | Call date, call amount, due date, payment status | Dec 10, 2025; $150,000; paid Dec 12, 2025 |
| Distribution history | Distribution date, amount, type (operating/sale), cumulative | Q4 2026: $9,000 (6% annual pref = $9,000/year on $150K) |
| Next distribution | Projected date and amount | Q1 2027: est. $2,250 (quarterly pref payment) |
| Documents | Offering docs (PPM, subscription agreement signed), K-1s, quarterly reports | 2025 K-1 (PDF); Q3 2026 report; subscription agreement (signed) |
| Sponsor updates | Narrative updates posted by Sponsor | "Q3 2026: 14 units renovated; rents on renovated units averaging $1,040..." |
| My pro rata share | My % of total LP equity; my pro rata of distributions | 6.0% ($150K / $2.5M); $540 per $9,000 distribution |

---

## Artifacts visible in Investor Portal

| Artifact | LP can see | LP can download | Notes |
|---|---|---|---|
| Offering terms summary | Yes | No (view-only) | Auto-generated from SDA + offering structure |
| PPM (Private Placement Memorandum) | Yes | Yes | Uploaded by Sponsor |
| Subscription agreement (signed) | Yes | Yes | LP's own signed document only |
| Capital call notices | Yes | Yes (PDF) | Issued by Sponsor; archived after payment |
| Quarterly LP reports | Yes | Yes (PDF) | Published by Sponsor from LP Relations Agent draft |
| Annual LP reports | Yes | Yes (PDF) | Published annually by Sponsor |
| K-1 (Schedule K-1) | Yes | Yes (PDF) | Uploaded by CPA / Sponsor; one per tax year |
| Distribution confirmations | Yes | No | Wire confirmation date and amount |
| Other LPs' commitment amounts | No | No | Sponsor-private; LP sees only their own |
| SDA / underwriting model | No | No | Sponsor-private |
| DD checklist or documents | No | No | Deal-room only |

---

## AI agents involved

**LP Relations Agent** (producing content for the portal)
- Drafts quarterly and annual reports based on NOI actuals vs. pro forma; Sponsor edits and publishes
- Produces draft distribution notices with per-LP amounts; Sponsor reviews before issuing
- Does not post directly to the portal; Sponsor is the publisher

No other agents active in the Investor Portal surface.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| LPs call or email Sponsor to ask about distribution timing | Investor Portal: next distribution date and projected amount visible to LP; Sponsor no longer the first call |
| LP can't find the signed subscription agreement | Portal documents section: signed subscription agreement in LP's document list |
| LP receives K-1 by mail or email attachment; can't find prior years | Portal: K-1 archive by year; downloadable PDF; always accessible |
| Sponsor manually emails quarterly reports to each LP | LP Relations Agent drafts report; Sponsor publishes to portal; all LPs see it simultaneously; no email distribution list |
| LP doesn't know how their pro rata compares to total raise | LP sees their % of total raise (6.0% for Ridgemont); not other LPs' amounts |
| First-time LP (Ridgemont Capital) needs more hand-holding | Portal is designed for the Ridgemont sub-persona: clear labels, no jargon, guided onboarding state when commitment is new |

---

## LP sub-persona considerations

The prototype must handle two distinct LP mental models:

**Sophisticated LP (Sunrise Capital Partners, $800K, family office, 3rd deal with Westbridge):**
- Wants data density: quarterly reports with variance tables, YTD cumulative return, IRR tracking
- May want a data export for their own portfolio tracking
- Notices if numbers are rounded or imprecise

**First-time LP (Ridgemont Capital, $150K, first multifamily deal):**
- Wants clarity over density: "Is my investment OK?" is the primary question
- Needs onboarding guidance: what is a capital call? when does it happen?
- Will call Sponsor if the portal isn't self-explanatory

Design tension: the portal must serve both without either sub-persona feeling under- or over-served. Resolution: default view is simple summary (Ridgemont-optimized); a "Detail view" toggle reveals the full variance table (Sunrise-optimized). This is a design system decision for the designer.

---

## Integration hooks (other personas and stages)

- Capital Raise surface: subscription signed by LP → appears in Investor Portal documents
- Capital Raise surface: capital call issued by Sponsor → LP sees it in Investor Portal
- Asset Management stage: LP Relations Agent report published → LP sees quarterly update in Investor Portal
- Exit stage: LP distribution notice issued → LP sees it in Investor Portal; wire date tracked
- Exit stage: K-1 uploaded by CPA → LP sees it in Investor Portal tax documents section
- LP logs into portal (mock session via Sponsor role-switch) → portal shows Bridgewater Flats as their active investment

---

## Validation questions for syndicators

1. What questions do your LPs ask most frequently between quarterly reports? What would they look up in a portal if they had one?
2. Do your larger LPs (family offices like Sunrise Capital Partners) want a data export, or is viewing in the portal sufficient?
3. Have you ever had an LP miss a capital call because they didn't know it was coming? What was the sequence of events?
4. Do your LPs care about seeing the deal's aggregate performance (total raise, total distributions) or only their own pro rata?
5. Would you want LPs to be able to add notes or ask questions inside the portal, or is that a can of worms you'd rather avoid?
