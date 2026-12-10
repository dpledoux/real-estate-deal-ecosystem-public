# Stage Brief: Due Diligence (DD)

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Magic moment:** [`product/strategy/magic-moment.md`](../../strategy/magic-moment.md)
**Deep PRD:** Drafted JIT before P10 Stage 1 (DD is build priority #1).

---

## Stage summary

DD is the highest-friction, highest-value stage in the prototype. All five support personas (Broker, Lender, Attorney, Title) are simultaneously active and interdependent. The Sponsor is coordinating at least four parallel workstreams: physical inspection (inspector → Sponsor), lender underwriting (Berkadia → Sponsor), legal review (Nkemdirim → Sponsor), and title work (Weston → Sponsor). Every workstream produces documents; those documents must be organized, version-controlled, and accessible to the right persona without the wrong persona seeing restricted data.

In the Bridgewater Flats timeline: DD period opens 2025-10-22, closes 2025-11-21 (30 days). Lender term sheet received 2025-11-05; loan commitment 2025-11-18.

DD is also the **magic moment surface** of this prototype. See [`product/strategy/magic-moment.md`](../../strategy/magic-moment.md) for the "aha moment" screen spec.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Sponsor / GP | Primary | Coordinating DD; reviewing all findings; making go/no-go decision; managing lender relationship; updating SDA with DD findings |
| Broker | Primary | Facilitating seller responses to DD requests; uploading seller-provided documents; managing information flow between parties |
| Lender | Primary | Underwriting the loan in parallel; requesting lender package documents; issuing term sheet and loan commitment |
| Attorney | Primary | Reviewing legal documents; negotiating PSA; reviewing title exceptions; drafting amendment language if DD findings require price adjustment |
| Title | Secondary | Issuing title commitment; identifying title exceptions for attorney review |
| LP Investor | Hidden | Capital Raise runs in parallel; LPs may see a "deal update" in the Investor Portal if Sponsor posts one, but LPs do not see DD documents or DD status |

---

## Key JTBD for this stage

**Sponsor:** "I want to know at any moment: what DD items are outstanding, which ones are blocking, and which persona is responsible — without making five phone calls."

**Broker:** "I want to get the seller's information to the right people fast and confirm everything is on track for closing."

**Lender:** "I want to see the lender package documents without chasing the broker, and I want to know when the commitment conditions are satisfied."

**Attorney:** "I want to confirm every legal document I need is in the vault and is the right version, and I want to see which title exceptions are still open."

**Title:** "I want to deliver my commitment and know it's been received and reviewed — and I want to see which title exceptions the attorney has flagged."

---

## Artifacts produced / consumed

| Artifact | Direction | Who produces | Who consumes |
|---|---|---|---|
| Inspection reports (structural, mechanical, roof, HVAC) | Produced | Inspector (uploaded by Sponsor or Broker) | Sponsor, Lender, Attorney |
| Phase I Environmental report | Produced | Environmental firm | Sponsor, Lender |
| Phase II Environmental (if Phase I flags) | Produced (conditional) | Environmental firm | Sponsor, Lender |
| Survey | Produced | Surveyor | Attorney, Title, Lender |
| Title commitment | Produced | Patricia Weston / First American | Attorney, Sponsor, Lender |
| Rent roll (updated — 60 units) | Produced | Seller via Broker | Sponsor (SDA update), Lender |
| T-12 (verified against bank statements) | Produced | Seller via Broker | Sponsor (SDA update), Lender |
| Lender term sheet | Produced | Sarah Okafor / Berkadia | Sponsor, Attorney |
| Loan commitment letter | Produced | Sarah Okafor / Berkadia | Sponsor, Attorney, Title |
| Draft PSA | Produced | David Nkemdirim (buyer's counsel) | Sponsor, Seller's counsel (Linda Marsh) |
| PSA amendments (if any) | Produced | David Nkemdirim | All parties |
| DD summary (AI-generated) | Produced | DD Agent | Sponsor only |
| SDA v3 (DD findings update) | Produced | Sponsor (after reviewing rent roll, T-12, inspection) | Sponsor, Lender (filtered view) |

---

## AI agents involved

**DD Agent** (primary agent for this stage)
- Input: inspection reports + Phase I environmental + T-12 + rent roll + any additional financial docs in the vault
- Output: DD summary with risk scoring by category: Physical (structure, HVAC, roof), Environmental, Financial (T-12 vs. pro forma variance), Legal (title exceptions, PSA open items), Title
- Boundary: Sponsor reviews the summary and confirms or modifies risk flags before marking any DD item "complete"
- Confidence scoring: low-confidence items flagged for mandatory Sponsor review

**Underwriter Agent** (re-triggered by DD findings)
- When Sponsor accepts updated T-12 or rent roll data, Underwriter Agent proposes a new SDA version (v3) with updated assumptions
- Sponsor approves the version before it becomes "active"

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| "Where's the title commitment?" — chasing Patricia Weston by email | Title has read-only access to upload their commitment directly to the vault; Sponsor sees it immediately; upload triggers a notification |
| Lender calling the broker for docs the broker doesn't have | Lender has read-only access to their filtered document set (lender package view); they pull what they need without calling anyone |
| DD checklist lives in a Word doc emailed around | DD checklist in the product: items by category, assignee, due date, status; Sponsor and each secondary persona see their items |
| Multiple versions of the draft PSA — which is final? | Document vault version history; Attorney uploads each revision; current draft is badged; signed final is marked with "Signed" badge |
| Inspection report finding isn't reflected in the SDA | DD Agent flags financials-relevant findings; Underwriter Agent proposes SDA update when T-12 / rent roll data changes |
| No single view of "what is blocking closing from happening?" | Blocking items flag: any DD item marked "blocking" appears in a dedicated "Blockers" panel on the Sponsor's DD dashboard |

---

## Integration hooks (other personas and stages)

- DD documents flow directly into the Closing stage document vault (no re-upload required; they're already in the vault)
- Lender term sheet issued in DD → populates Closing stage: lender funding conditions
- PSA signed in DD → gating criterion to enter Closing stage
- Capital Raise running in parallel: LPs may receive a deal update when DD clears (Sponsor-triggered post from Capital Raise surface)
- Attorney closes out DD checklist items → closing checklist seeded from DD checklist items that carry forward

---

## The multi-persona doc vault at DD

The document vault at DD stage is organized by category, not by upload date. Default groupings (Sponsor can customize):

| Category | Who uploads | Who sees |
|---|---|---|
| Physical — Inspections | Sponsor / Broker | Sponsor, Lender, Attorney |
| Environmental | Sponsor | Sponsor, Lender |
| Financial — T-12 & Rent Roll | Broker (seller-provided) | Sponsor, Lender |
| Legal — PSA & Amendments | Attorney | Sponsor, Attorney |
| Lender Package | Lender (term sheet, commitment) | Sponsor, Lender |
| Title | Title (commitment, exceptions) | Sponsor, Attorney, Title |
| Seller Disclosures | Broker | Sponsor, Attorney |

Each document has: uploaded-by, uploaded-at, version number, "Signed" badge (when applicable), AI summary (1-sentence; produced by DD Agent), risk flag (if DD Agent flagged it).

---

## Validation questions for syndicators

1. What is the single most common reason a deal falls out of DD for you — inspection findings, financing, title, or something else?
2. How do you manage the parallel lender / attorney / title workstreams today? A spreadsheet? Email folders? Shared drive?
3. Does your lender typically have self-serve access to your deal documents, or do you send them a package? Would they use read-only access if it existed?
4. When DD is done, how do you know it's done? Is there a specific person who signs off, or is it more of a collective "everything looks OK" moment?
5. Have you ever had a deal fall out because a title exception surfaced too late? What was the exception, and would earlier visibility have changed the outcome?
