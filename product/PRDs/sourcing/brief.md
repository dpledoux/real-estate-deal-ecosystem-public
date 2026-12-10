# Stage Brief: Sourcing

**Parent PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../vertical-slice-prototype-prd.md)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../strategy/canonical-deal.md)
**Deep PRD:** Drafted JIT before P10 Stage — Sourcing build begins.

---

## Stage summary

Sourcing is the entry point for every deal. The Sponsor (or Broker, on sell-side) identifies a property, ingests whatever broker materials exist, runs a quick-look underwriting, and decides whether to pursue formally (move to LOI) or pass. In the Bridgewater Flats scenario, Ryan Castellano of Marcus & Millichap OKC circulates a polished Offering Memorandum via email on 2025-09-15.

---

## Primary personas

| Persona | Role | What they do in this stage |
|---|---|---|
| Sponsor / GP | Primary | Receives broker OM; decides whether to pursue; runs initial underwriting (SDA quick-look); enters deal into pipeline |
| Broker | Primary | Circulates OM; answers Sponsor questions; facilitates initial financial data requests |
| LP Investor | N/A | Not engaged at Sourcing; may receive early "soft pitch" from Sponsor off-platform |
| Lender | N/A | Not formally engaged; Sponsor may pull a soft quote informally |
| Attorney | N/A | Not engaged |
| Title | N/A | Not engaged |

---

## Key JTBD for this stage

**Sponsor:** "I want to decide quickly whether this deal is worth pursuing — without spending 3 hours in a spreadsheet to find out it doesn't pencil."

**Broker:** "I want to get my OM in front of the right buyer, get an indication of interest, and not have to answer the same questions 12 times."

---

## Artifacts produced / consumed

| Artifact | Direction | Format |
|---|---|---|
| Offering Memorandum (OM) — broker version | Consumed | PDF (3 input styles — see canonical-deal.md) |
| Initial SDA quick-look | Produced | SDA v1 (extracted + Sponsor-supplemented inputs) |
| Deal record | Produced | Sourcing stage, deal page created in pipeline |
| Tour notes / site visit photos | Produced | Optional; uploaded to document vault, Sourcing category |
| Indication of Interest (IOI) | Produced | Informal; may be a note or in-app message to Broker |
| Soft quote from lender | Consumed (optional) | Not formally entered until LOI; captured as a note |

---

## AI agents involved

**Underwriter Agent** (primary agent for this stage)
- Input: broker OM in any of the three input formats (polished OM, abbreviated flyer, raw dump)
- Output: SDA model with extracted and normalized inputs; confidence score per field; data-gap flags
- Boundary: Sponsor reviews field-by-field before committing SDA v1
- Trigger: Sponsor uploads OM or drops files into the deal intake flow

No other agents are active at Sourcing.

---

## Friction points addressed

| Friction today | How we address it |
|---|---|
| Manual re-keying of 40+ SDA fields from broker PDF | Underwriter Agent extracts and normalizes; Sponsor confirms or corrects |
| Dealing with abbreviated flyers that lack T-12 and rent roll | Data-gaps prompt surfaces exactly what's missing; Sponsor can request full OM from Broker inside the platform |
| Raw dump (scattered files, inconsistent naming) loses Sponsors | Confidence scoring + field-tagging UI; agent accepts all file types; human review mode for low-confidence fields |
| No record of which deals were passed on and why | Deal record created at intake; Sponsor can mark "passed" with a reason note; pipeline shows both active and passed deals |
| Soft lender quote not captured anywhere | Note field in Sourcing stage; later promoted to formal term sheet record at LOI/DD |

---

## Integration hooks (other personas and stages)

- Broker submits or uploads OM → Sponsor receives in sourcing intake flow (Broker can be invited to deal at this stage or remain external)
- Underwriter Agent output feeds directly into Underwriting tab (continuous SDA history begins at v1, Sourcing)
- If Sponsor pursues, deal transitions to LOI stage; SDA v1 is preserved and a new version created when LOI terms are set
- Sourcing stage documents (OM, tour notes) persist in the document vault throughout the deal lifecycle

---

## Validation questions for syndicators

1. How do you first receive a broker OM — email attachment, CoStar, LoopNet, direct text? Does the input channel matter for intake?
2. What's the minimum information you need to decide to pursue? What sends a deal to the "pass" folder immediately?
3. Do you pull a soft lender quote before submitting an LOI, or after? How does that soft quote factor into your SDA?
4. How do you track deals you've passed on? Do you want to revisit them?
5. Does a broker ever submit materials directly to your underwriting tool, or is email always the intermediary?
