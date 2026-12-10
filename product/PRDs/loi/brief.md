# Stage Brief: LOI (Letter of Intent)

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Glossary:** [`docs/domain/glossary.md`](../../../docs/domain/glossary.md)
**Deep PRD:** Drafted JIT before P10 LOI stage build.

---

## Stage summary

The LOI stage begins when the Sponsor decides to formally offer on a property and ends when a signed LOI is countersigned by the seller (or the deal falls out). In the Bridgewater Flats timeline: LOI submitted 2025-10-02, accepted 2025-10-10. Duration: 8 days. This is a relatively fast LOI by commercial standards; typical is 1–4 weeks of back-and-forth.

The LOI sets the terms that anchor the entire subsequent deal: price, contingencies, DD period length, EMD amount and refundability conditions, closing timeline, and any seller credits. The Broker mediates between parties; the Attorney may review (especially the contingency language) but plays a limited role pre-PSA.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Sponsor / GP | Primary | Drafts or directs LOI; negotiates price and terms; tracks LOI status; monitors expiration; sets DD period length |
| Broker | Primary | Mediates LOI exchange; facilitates seller response; tracks counter-offers; uploads signed LOI to vault |
| Attorney | Secondary | May review LOI (especially contingency language and EMD refundability); limited involvement pre-PSA |
| Lender | N/A | Not formally engaged; Sponsor may begin informal lender conversations but no term sheet yet |
| LP Investor | N/A | Capital Raise surface may open in parallel (Sponsor begins soft-pitching deal to LPs), but LP not engaged in LOI mechanics |
| Title | N/A | Not engaged |

---

## Key JTBD for this stage

**Sponsor:** "I want to get a signed LOI fast, with terms I can execute on — and I want to know which version is the final one without searching through my email."

**Broker:** "I want to move the deal from 'interested buyer' to 'under contract' as fast as possible, with minimal back-and-forth friction."

**Attorney:** "I want to confirm the contingency language protects the buyer before we're locked in."

---

## Artifacts produced / consumed

| Artifact | Direction | Notes |
|---|---|---|
| LOI v1 (draft) | Produced by Sponsor | Key terms: price ($10M), DD period (30 days), EMD ($200K), closing target (Dec 12), seller credit ($500K renovation) |
| LOI v2... vN (counter-offers) | Produced by Seller via Broker | Each iteration tracked with version history in vault |
| Signed LOI (final) | Produced | Signed by both parties; "signed version" badge in vault; canonical reference for all subsequent docs |
| EMD wire confirmation | Produced | Sponsor wires EMD to escrow; Title issues escrow receipt |
| SDA v2 (LOI terms update) | Produced | Sponsor updates SDA with accepted price and terms; new version created |

---

## AI agents involved

No AI agents are active in the LOI stage in v1 of the prototype. The Underwriter Agent is available (for SDA updates) but does not run automatically on LOI events. A future "LOI Drafting Agent" is specced as a P9 stretch goal: takes SDA outputs and templates an LOI draft, which Sponsor edits before sending.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| "Which LOI is the final one?" — multiple versions emailed | Document vault with version history; "Signed" badge on the countersigned final; all prior drafts archived |
| LOI expiration date not tracked | LOI expiration field on the deal record; dashboard alert when expiration is approaching |
| Broker sends wrong version to title | Vault enforces signed-version as the canonical reference; only the signed version is shareable externally |
| EMD wire not recorded anywhere | EMD wire confirmation field + optional attachment; status shown on deal record |
| SDA not updated to reflect accepted LOI terms | Prompt to create SDA v2 after LOI acceptance; delta note pre-populated: "LOI accepted — price $X, terms Y" |

---

## Integration hooks (other personas and stages)

- Signed LOI triggers move to DD stage (gating criterion: LOI signed by both parties + EMD deposited)
- LOI terms (price, DD period, closing date) populate forward into Closing timeline
- Capital Raise surface opens in parallel: Sponsor begins sharing deal with LPs once LOI is accepted (this is the typical sequencing; some Sponsors pitch LPs pre-LOI)
- Broker upload of signed LOI to vault grants them document-upload access; Sponsor retains admin control
- Attorney review of LOI (if engaged) appears as a task in the LOI stage checklist

---

## Validation questions for syndicators

1. How many LOI iterations do you typically go through on a deal like Bridgewater Flats? Is 2 rounds typical, or do you see 5+?
2. Do you draft LOIs in Word/Google Docs and email them, or do you use a template tool? Would a Sponsor-side LOI drafting interface replace that, or would you still want to draft in Word?
3. At what point do you engage your attorney on the LOI — always, sometimes, or never? What triggers engagement?
4. When do you first start talking to LPs about a deal — before LOI, at LOI acceptance, or after PSA? How does that timing affect your capital raise process?
5. Where do you record the EMD wire today — your own spreadsheet, the title company's escrow tracker, both?
