---
**Phase:** P5b (Phase 5 — Data model + integration boundaries)
**Related PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../../product/PRDs/vertical-slice-prototype-prd.md)
**Related RFC:** [`engineering/rfcs/data-model-rfc.md`](./data-model-rfc.md) (sibling — P5a; defines IntegrationState shape)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../product/strategy/canonical-deal.md)
**Source plan:** [`plans/2026-05-24-vertical-slice-prototype.html`](../../plans/2026-05-24-vertical-slice-prototype.html) (Phase 5b)
**Status:** Draft — pending `reviewer` sign-off
**Last updated:** 2026-05-25

---

# Integration Boundaries RFC — Vertical-Slice Prototype

## 1. Problem recap

The prototype talks to no real third-party systems — all data is MSW-mocked. But the **shape** of those integrations must be decided now, because (a) it changes the Deal schema (where do timestamps live? what flags do Documents carry?), (b) it dictates which UI affordances exist (refresh button, "outdated" badge, "add to calendar" link), and (c) deferring this decision forces a rework when a real backend lands. The PRD names five integration targets — Yardi, AppFolio, DocuSign, KYC/AML, Email/Calendar — and this RFC decides for each: pattern (mirror / webhook / outbound link / feed), MSW mock strategy, schema implications, and unhappy paths.

This RFC does not implement integrations. It establishes the contract so MSW handlers in P10 stay aligned with what a real integration would look like.

---

## 2. Design principles

1. **Real shape, fake plumbing.** Every mock looks like what a real API/webhook would deliver. No mock-specific fields leak into schemas.
2. **Read before write.** v1 is overwhelmingly read-only mirrors. We do not write back to Yardi or AppFolio. DocuSign is the only inbound write path (and it's a status update, not document upload).
3. **Surface staleness.** Every mirrored field carries `lastSyncedAt` and a status. UI is responsible for rendering "outdated" affordances; the schema makes it possible.
4. **Outbound links are not integrations.** KYC is a link out to a third-party service. The prototype tracks the status the Sponsor records manually but does not call the KYC API.
5. **Deferred is documented.** Email send, calendar two-way sync, KYC programmatic flow — all explicitly v2. We record the gap so a future engineer doesn't re-litigate.

---

## 3. Integration patterns — a taxonomy

| Pattern | Direction | Mutates our state | Example |
|---|---|---|---|
| **Read-only mirror** | External → us | Yes (replaces snapshot) | Yardi rent roll, AppFolio distributions |
| **Webhook inbound** | External event → us | Yes (event-driven update) | DocuSign signature complete |
| **Outbound feed** | Us → external | No (external consumes our data) | iCal milestone export |
| **Outbound link only** | Us → external (browser nav) | No | KYC service handoff |
| **Two-way sync** | Bidirectional | Yes | (None in v1 — deferred) |

---

## 4. Per-tool specifications

### 4.1 Yardi (property management)

**What Yardi holds:** Lease data, tenant info, rent roll, operating expenses, vacancy. Owned by whoever manages the property — pre-close, that's the seller's PM; post-close, Ironbridge.

**What we need:** Rent roll and expense snapshot for display in the Asset Management tab. Sponsor wants to see "current rent roll" and "trailing-12 NOI" against the SDA pro forma without leaving the deal page.

**Pattern:** **Read-only mirror.** Sync daily; display in the Asset Mgmt tab.

**Timing:** Active starting at Closing. Pre-close, Yardi data on the same property is the seller's; the rent roll arrives as a DD document, not via Yardi sync. (We model DD rent roll as a `Document` with `category: "rent-roll"`. Yardi sync replaces it for asset-mgmt phase.)

**Schema implications:**
- `IntegrationState.yardi: { lastSyncedAt, status }` — already in the data model RFC.
- New entity (optional, only loaded when Asset Mgmt tab opens): `YardiSnapshot`.

```ts
// prototype/src/schemas/integrations/YardiSnapshot.ts
import { z } from "zod";

export const YardiUnitSchema = z.object({
  unitNumber: z.string(),
  bedrooms: z.number().int().nonnegative(),
  squareFeet: z.number().int().positive(),
  currentRent: z.number().nonnegative(),
  marketRent: z.number().nonnegative(),
  leaseStart: z.string().datetime().optional(),
  leaseEnd: z.string().datetime().optional(),
  status: z.enum(["occupied", "vacant", "notice", "model"]),
});

export const YardiExpenseLineSchema = z.object({
  category: z.string(),                // "Taxes", "Insurance", "Utilities — Water"
  trailing12Total: z.number(),
  monthlyAverage: z.number(),
});

export const YardiSnapshotSchema = z.object({
  dealId: z.string().uuid(),
  syncedAt: z.string().datetime(),
  units: z.array(YardiUnitSchema),
  expenses: z.array(YardiExpenseLineSchema),
  occupancyPct: z.number().min(0).max(1),
  monthlyGpr: z.number(),
  trailing12Noi: z.number(),
});
export type YardiSnapshot = z.infer<typeof YardiSnapshotSchema>;
```

**Mock strategy:** Static JSON per deal at `prototype/src/mocks/fixtures/yardi/bridgewater-flats.json`. MSW handler at `GET /api/integrations/yardi/:dealId` returns it with `syncedAt` set to 2 hours ago, surfacing the "outdated 2h" UI affordance.

**UI affordances:**
- "Last synced 2h ago" badge on Asset Mgmt tab.
- "Refresh" button — MSW handler simulates a 1.5s delay then updates `syncedAt`.
- If status is `error`, render error banner with retry.

**Unhappy paths:**
- Sync fails mid-fetch → `IntegrationState.yardi.status: "error"`, last successful snapshot retained.
- Yardi rent roll mismatches DD rent roll (different unit count, different rents) → UI flags discrepancy; Sponsor reconciles manually.
- No Yardi connection configured (pre-close) → Asset Mgmt tab shows "Connect Yardi" CTA; SDA-projected pro forma displayed instead.

**Out of scope v1:** Writing rent updates back to Yardi. Lease modification. Tenant communication.

**Visibility:** Yardi snapshot visible to Sponsor and Lender (post-close, for covenant verification). Not visible to LPs, Broker, Attorney, Title.

---

### 4.2 AppFolio (investment management)

**What AppFolio holds:** LP capitalization table, distributions, K-1 generation, capital call mechanics. For Sponsors not on a Juniper Square-class portal, AppFolio's investment management product is a common substrate.

**What we need:** LP distributions on-demand pull for the Investor Portal. When an LP opens their portal, we show their distributions sourced from AppFolio (not our own ledger).

**Pattern:** **Read-only mirror — on-demand.** Pulled when the Investor Portal opens; cached for the session.

**Schema implications:**
- `IntegrationState.appfolio` — sync status.
- Existing `CapitalCommitment.distributions[]` in the data model RFC is the mirror target. We **do not** create a parallel AppFolio entity; instead the AppFolio sync populates `CapitalCommitment.distributions[]` and is treated as the source of truth.
- New flag on `Distribution`: `sourcedFrom: "manual" | "appfolio"`.

```ts
// patch to data-model-rfc.md §3.6 — add to DistributionSchema:
export const DistributionSchema = z.object({
  id: z.string().uuid(),
  distributionDate: z.string().datetime(),
  amount: z.number().positive(),
  type: z.enum(["preferred-return", "return-of-capital", "promote", "sale-proceeds"]),
  wireConfirmation: z.string().optional(),
  sourcedFrom: z.enum(["manual", "appfolio"]).default("manual"),  // NEW
  appfolioRecordId: z.string().optional(),                         // NEW — for reconciliation
});
```

**Mock strategy:** Static distribution list at `prototype/src/mocks/fixtures/appfolio/bridgewater-flats-distributions.json`. MSW handler at `GET /api/integrations/appfolio/:dealId/distributions` returns it. The MSW seed for `CapitalCommitment.distributions[]` for asset-mgmt phase is populated from this fixture (single source).

**UI affordances:**
- "Synced from AppFolio" badge per distribution row in the Investor Portal.
- "Last synced X minutes ago" footer.
- Manual-entry distributions show "Entered by Sponsor" badge instead.

**Unhappy paths:**
- AppFolio sync returns a distribution we don't have a `CapitalCommitment` for (orphan) → quarantine: show in Sponsor's reconciliation queue, do not surface to LP.
- LP entity name in AppFolio doesn't match our `Party.firmName` → manual link required; Sponsor maps in a settings UI (v2; for prototype, pre-mapped in fixture).
- Sync returns stale data while a new distribution is in flight → "syncing" state on the row.

**Out of scope v1:** Writing K-1 metadata to AppFolio. Initiating capital calls through AppFolio. Two-way commit/uncommit syncing.

**Visibility:** Distributions surface to the LP they belong to (via `visibleToPartyIds` on Document for the wire confirmation; via `CapitalCommitment` projection for the row). Sponsor sees all. Lender sees aggregate (covenant context) only.

---

### 4.3 DocuSign (document signing)

**What DocuSign holds:** Signature workflows; signed PDFs; signature audit trail (signer email, IP, timestamp).

**What we need:** When a document we manage (PSA, subscription agreement, lender docs) is sent for signature, the signature status flows back to update the document's `versions[].isSigned` flag. We do not host the signing UI — DocuSign owns that.

**Pattern:** **Webhook inbound.** Outbound: we send a "request signature" call (mocked in v1 as a no-op success). Inbound: DocuSign posts a webhook when signed; we update the Document version.

**Schema implications:**
- `IntegrationState.docusign` — sync status (last webhook received).
- Existing `DocumentVersion.isSigned`, `signedAt`, `signatureProvider: "docusign"` already cover this in the data model RFC.
- New entity: `DocuSignEnvelope` — tracks the signature request lifecycle.

```ts
// prototype/src/schemas/integrations/DocuSignEnvelope.ts
import { z } from "zod";

export const DocuSignEnvelopeStatusSchema = z.enum([
  "draft", "sent", "delivered", "completed", "declined", "voided",
]);

export const DocuSignSignerSchema = z.object({
  partyId: z.string().uuid(),
  email: z.string().email(),
  status: z.enum(["pending", "signed", "declined"]),
  signedAt: z.string().datetime().optional(),
});

export const DocuSignEnvelopeSchema = z.object({
  envelopeId: z.string(),                       // DocuSign-side ID
  dealId: z.string().uuid(),
  documentId: z.string().uuid(),                // FK to Document on the Deal
  documentVersionNumber: z.number().int().positive(),
  status: DocuSignEnvelopeStatusSchema,
  signers: z.array(DocuSignSignerSchema).min(1),
  sentAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
});
export type DocuSignEnvelope = z.infer<typeof DocuSignEnvelopeSchema>;
```

**Storage:** Envelopes are not nested in Deal — they are looked up by `documentId`. MSW handler at `GET /api/integrations/docusign/envelopes?dealId=...` returns the list.

**Mock strategy:**
- Fake webhook: a "Mark as signed" button in the Sponsor/Attorney UI fires a `POST /api/integrations/docusign/_webhook` (the underscore signals this is a mock dev-only endpoint). The MSW handler updates the matching `DocuSignEnvelope.status` to `completed` and sets the underlying `Document.versions[N].isSigned = true`.
- This simulates the real flow without involving DocuSign at all.

**UI affordances:**
- "Send for signature" button on a Document — fires a mock outbound; envelope status becomes `sent`.
- "Pending DocuSign signature" badge on the Document while envelope is `sent` / `delivered`.
- "Signed via DocuSign" badge with timestamp once completed.
- "Mark as signed (dev)" button visible only in dev/demo mode.

**Unhappy paths:**
- Webhook arrives for an envelope we don't recognize → log to `IntegrationState.docusign.errorMessage`, surface in Sponsor admin.
- Document version mutates (Sponsor uploads a new PSA redline) while a signature is pending → old envelope auto-voided; UI prompts "Re-send for signature?".
- Signer declines → envelope status `declined`; UI surfaces to Attorney/Sponsor; document remains unsigned.
- Out-of-order webhooks (rare): later event has earlier timestamp → idempotent — update wins by `status` priority (`completed` > `delivered` > `sent`).

**Out of scope v1:** Real DocuSign API integration. Embedded signing experience inside our UI. Multi-party sequential routing logic.

**Visibility:** Envelopes inherit visibility from their Document — same `visibility[]` and `visibleToPartyIds` rules.

---

### 4.4 KYC / AML

**What's external:** Sponsor must KYC each LP (sometimes via Crunchbase / OFAC list / Parallel Markets / VerifyInvestor / manual document review) before accepting their commitment. The output is a pass/fail status and a reference to an external record.

**What we need:** Track KYC status per LP commitment. We do NOT store KYC documents (IDs, financial statements, etc.) — those live with the third-party service.

**Pattern:** **Outbound link only.** Sponsor clicks "Run KYC" → opens a third-party service in a new tab. Returns to our app and manually updates the status. No API call, no webhook.

**Schema implications:**
- Existing `CapitalCommitment.kycStatus` and `kycExternalRef` in the data model RFC.
- No new entity. The "link out" is a UI affordance, not a data structure.

**Mock strategy:** Not mocked in MSW. Acknowledged gap. The Sponsor UI shows a `kycStatus` dropdown ("todo / in-review / passed / rejected") and a "Link to external KYC record" text field. No fetch calls.

**UI affordances:**
- Per-LP "KYC status" pill on the Capital Raise ledger.
- "Open KYC service" outbound link (target external; we display a static placeholder URL in the prototype).
- Warning banner when funding is attempted before KYC passes: "KYC not passed — funding requires KYC clearance."

**Unhappy paths:**
- LP funds before KYC passes → Sponsor sees a warning; the wire confirmation still records, but a `kyc-required-after-fund` flag surfaces. (Schema does not block this — KYC is a process control, not a data integrity constraint.)
- KYC rejected after commitment was hard-committed → `kycStatus: "rejected"` + Sponsor manually moves commitment to `withdrawn`.
- KYC reference link rot → the external URL is just a string; we don't validate it.

**Out of scope v1:** Programmatic KYC integration with any specific provider. Storing KYC artifacts. AML continuous monitoring.

**Visibility:** `kycStatus` and `kycExternalRef` visible to Sponsor only. LP does not see their own KYC status field in the prototype (they handle KYC outside our product); pattern can be revisited if LP-facing KYC flow becomes a feature.

---

### 4.5 Email / Calendar

**What's external:** The Sponsor's calendar (Google Calendar, Outlook, iCloud) and email inbox.

**What we need:** Sponsor wants deal milestones (DD expires, closing target, capital call deadlines) on their personal calendar. Email integration (sending capital call notices, deal updates, signing requests) is desirable but defer.

**Pattern:** **Outbound feed (iCal export).** We expose an iCal feed URL per deal; the Sponsor adds it to their calendar. Email integration is **out of scope v1**.

**Schema implications:**
- `IntegrationState.calendarFeed` — tracks whether the feed has been "subscribed" (one-time CTA flag).
- Existing `Task.dueDate` is the source for calendar events. No additional schema needed.

```ts
// Read model — derived, not stored. Computed on the fly.
export type CalendarEvent = {
  id: string;                       // stable: `deal-{id}-task-{id}` or `deal-{id}-milestone-{name}`
  title: string;                    // "DD closes — Bridgewater Flats"
  description: string;
  start: string;                    // ISO datetime
  end?: string;
  url: string;                      // deep link back to the deal page
};
```

**Mock strategy:**
- Static milestone list per deal at `prototype/src/mocks/fixtures/calendar/bridgewater-flats.json`.
- MSW handler at `GET /api/integrations/calendar/:dealId.ics` returns a synthesized iCal string (RFC 5545) on demand. Engineer can verify by curling the endpoint.

**UI affordances:**
- "Add to calendar" button per deal — opens the .ics endpoint as a download/webcal link.
- "Milestones" sidebar on the deal page listing upcoming dates (sourced from `Task.dueDate` filtered to milestone-tagged tasks).

**Unhappy paths:**
- Task `dueDate` changes after the calendar has been subscribed → iCal UID stable (based on task ID); calendar client updates on next poll. We accept lag.
- Sponsor revokes the feed → not modeled; the URL just stops being fetched. No callback mechanism.

**Out of scope v1:**
- Email send (capital call email, LP update email, signing request email — all v2).
- Inbound email parsing (broker forwards an OM via email → auto-create deal).
- Two-way calendar sync (events created on the calendar are NOT reflected back in the deal).

**Visibility:** Calendar feed visible to Sponsor only. LP could in v2 have their own feed showing their capital call due dates.

---

## 5. Summary table

| Tool | Current data (theirs) | Our integration need | Pattern | MSW mock | Visibility | Schema impact |
|---|---|---|---|---|---|---|
| **Yardi** | Rent roll, expenses, leases | Daily sync of rent roll + expenses for Asset Mgmt | Read-only mirror | Static JSON per deal; "Refresh" button simulates sync | Sponsor, Lender (post-close) | `IntegrationState.yardi`; new `YardiSnapshot` entity |
| **AppFolio** | Cap table, distributions, K-1s | On-demand pull of distributions for Investor Portal | Read-only mirror | Static distribution list; populates `CapitalCommitment.distributions[]` | Sponsor; LP for own row | `Distribution.sourcedFrom`, `Distribution.appfolioRecordId`; `IntegrationState.appfolio` |
| **DocuSign** | Signed PDFs, signature events | Update Document version signed flag on signature complete | Webhook inbound | Fake "Mark as signed" button; mock `_webhook` endpoint | Inherits Document visibility | New `DocuSignEnvelope` entity; uses existing `DocumentVersion.isSigned` |
| **KYC / AML** | Identity verification records | Track per-LP KYC status; link to external record | Outbound link only | Not mocked (acknowledged gap) | Sponsor only | None new — uses `CapitalCommitment.kycStatus` + `kycExternalRef` |
| **Email / Calendar** | Sponsor's personal calendar | Milestone export as iCal feed | Outbound feed | Synthesized .ics from `Task.dueDate` | Sponsor only | None new — derived from `Task` |

---

## 6. Cross-cutting trade-offs

| Decision | Option A | Option B | Chosen | Rationale |
|---|---|---|---|---|
| **AppFolio distributions: parallel entity vs. populate existing** | Populate existing `CapitalCommitment.distributions[]` (current) | New `AppFolioDistribution` mirror entity | A | Avoid double source of truth; `sourcedFrom` flag preserves provenance |
| **Yardi rent roll: store vs. fetch live** | Store `YardiSnapshot` (current) | Live fetch per render | A | Sync is daily, not real-time; staleness is desirable to display |
| **DocuSign envelopes: nested in Deal vs. separate** | Separate, indexed by documentId (current) | Nested under Document | A | Envelope lifecycle independent of Document version churn; cleaner separation |
| **KYC mocking** | Not mocked, manual status (current) | Mock a fake "passes everything" API | A | Manual reflects real Sponsor workflow; mock would be misleading |
| **iCal feed: generated or stored** | Generated on demand from Tasks (current) | Stored .ics file | A | Tasks change; regenerate is cheap; static would diverge |
| **Webhook auth in MSW mock** | None (anyone can hit `_webhook`) | Mock HMAC verification | A | Prototype only; underscore prefix flags dev-only; not security-modeled |
| **Sync timestamps on every entity vs. one IntegrationState** | Single `IntegrationState` on Deal (current) | Per-entity `lastSyncedAt` | A | Co-locates all integration health; one place to audit |
| **Two-way Yardi sync** | Deferred to v2 (current) | Build now with mock | Deferred | PRD explicitly out-of-scope; no Sponsor workflow needs it in prototype |
| **Email send** | Deferred to v2 (current) | Mock the send pipeline | Deferred | UI affordances for "send capital call" can render the button without wiring the send; defer the full pipeline |

---

## 7. Unhappy paths (cross-cutting)

| Path | What happens | How handled |
|---|---|---|
| **Multiple integrations stale simultaneously** | Yardi 6h old, AppFolio 2d old, DocuSign healthy | `IntegrationState` surfaces a "Health" indicator per tool; Sponsor dashboard shows worst-case badge |
| **Integration data conflicts with deal-room data** | Yardi rent roll says 58 occupied, our DD doc says 56 | UI flags reconciliation issue in Asset Mgmt; does not auto-resolve |
| **Sponsor disables an integration** | Switch off Yardi sync | `IntegrationState.yardi.status: "not-configured"`; existing snapshot data retained but marked "static" |
| **Integration returns malformed data** | Yardi sync returns a unit row missing `unitNumber` | Zod parse fails at boundary; sync marked `error`; last good snapshot retained |
| **Webhook flood (DocuSign)** | 50 webhooks in a second for the same envelope | Idempotent updates by envelope ID + status priority; no duplicates |
| **Calendar feed accessed by unauthenticated party** | Someone has the URL | v1 prototype: URL is unguessable but not authenticated; production: HMAC-signed URLs (v2 concern) |
| **KYC link out, Sponsor never returns** | Status stays `in-review` forever | UI nags after N days; not auto-resolved |
| **AppFolio LP entity not yet mapped** | Distribution arrives for an LP we don't know | Quarantine — see §4.2 |

---

## 8. File layout

```
prototype/src/
├── schemas/
│   ├── integrations/
│   │   ├── YardiSnapshot.ts
│   │   ├── DocuSignEnvelope.ts
│   │   └── index.ts
│   ├── IntegrationState.ts                 # from data-model-rfc §3.9
│   └── CapitalCommitment.ts                # patched with sourcedFrom (§4.2)
├── mocks/
│   ├── fixtures/
│   │   ├── yardi/bridgewater-flats.json
│   │   ├── appfolio/bridgewater-flats-distributions.json
│   │   └── calendar/bridgewater-flats.json
│   └── handlers/
│       ├── integrations/
│       │   ├── yardi.ts                    # GET /api/integrations/yardi/:dealId
│       │   ├── appfolio.ts                 # GET /api/integrations/appfolio/:dealId/distributions
│       │   ├── docusign.ts                 # GET envelopes; POST _webhook (dev)
│       │   └── calendar.ts                 # GET /api/integrations/calendar/:dealId.ics
│       └── index.ts
└── lib/
    └── ical.ts                             # synthesize iCal from Tasks
```

---

## 9. Migration / rollout

Greenfield — no migration. Establishment order:

1. Add `IntegrationState` to Deal schema (already in data-model-rfc).
2. Implement Yardi mirror first (highest UI surface; Asset Mgmt tab).
3. AppFolio: patch `Distribution` schema; populate fixture from AppFolio mock.
4. DocuSign envelope entity + fake webhook button. Lowest engineering risk; high demo value.
5. iCal feed last (derived, no new schema).
6. KYC: UI affordances only.

**When real backends land:**
- Yardi: replace MSW handler with real Yardi API client; schema stays.
- AppFolio: same.
- DocuSign: real webhook endpoint replaces `_webhook`; signature verification added.
- iCal: same generator, served at the same path.
- KYC: integrate a real provider (Parallel Markets / VerifyInvestor); schema additions deferred until then.

---

## 10. Open questions for reviewer

1. **Should Yardi sync be eager (on deal load) or lazy (on Asset Mgmt tab open)?** Current default is lazy — saves payload on every deal fetch. Trade-off: Sponsor opens deal, expects Asset Mgmt sidebar widget to render — needs the sync. Lean: lazy with a header preview widget that fetches a thin summary.
2. **Single AppFolio mapping table or per-LP linkage on CapitalCommitment?** Current: `appfolioRecordId` on `Distribution` (after sync). v2 may need a per-LP `appfolioInvestorId` field for proactive mapping. Defer.
3. **DocuSign multi-party PSA flow (Buyer signs, then Seller signs)** — `signers[]` is multi-party already, but routing logic (sequential vs. parallel) is not modeled. Acceptable for prototype because the UI just shows "X of Y signed."
4. **Calendar event for AI Agent action approvals?** Currently the iCal feed only surfaces tasks. Agent actions awaiting approval are arguably calendar-worthy. Defer.
5. **Should we mock a "syncing now" intermediate state for Yardi/AppFolio?** Currently the refresh button updates instantly after a 1.5s simulated delay. A staleness indicator that ticks down would be more realistic but adds UI complexity. Lean: keep it simple; add if demo feedback requests it.

---

## 11. Sign-off checklist

- [ ] Every named tool (Yardi, AppFolio, DocuSign, KYC, Email/Calendar) has a decided pattern, MSW strategy, visibility rule, and unhappy-path list.
- [ ] Schema implications referenced back to `data-model-rfc.md` for engineer to thread through.
- [ ] No integration assumes a backend that isn't there — all are MSW-compatible.
- [ ] Reviewer (architect) confirms: real-shape APIs (a future backend slots in without schema churn); webhook flow is idempotent; outbound link pattern preserves Sponsor workflow.
- [ ] `feature-index.yaml` updated with sibling `eng-rfc` reference under `prototype.vertical-slice-prototype` if not already done in P5a.
