---
**Phase:** P5a (Phase 5 — Data model + integration boundaries)
**Related PRD:** [`product/PRDs/vertical-slice-prototype-prd.md`](../../product/PRDs/vertical-slice-prototype-prd.md)
**Related RFC:** [`engineering/rfcs/integration-boundaries-rfc.md`](./integration-boundaries-rfc.md) (sibling — P5b)
**Canonical deal:** [`product/strategy/canonical-deal.md`](../../product/strategy/canonical-deal.md)
**Personas:** [`docs/domain/personas.md`](../../docs/domain/personas.md)
**Deal lifecycle:** [`docs/domain/deal-lifecycle.md`](../../docs/domain/deal-lifecycle.md)
**Source plan:** [`plans/2026-05-24-vertical-slice-prototype.html`](../../plans/2026-05-24-vertical-slice-prototype.html) (Phase 5a)
**Status:** Draft — pending `reviewer` sign-off
**Last updated:** 2026-05-25

---

# Data Model RFC — Vertical-Slice Prototype

## 1. Problem recap

The prototype must render a single deal (Bridgewater Flats) across six personas with materially different data visibility, all from one shared data graph. The data model has to: (a) compose a Deal out of independent entities (Property, Parties, Documents, Tasks, SDA, Capital Commitments, AI Agent Actions); (b) gate every field by persona role at the schema layer, not in component code; (c) answer "show me LP Sarah's view of the Bridgewater Flats capital raise" in a single query that produces a persona-filtered tree; and (d) match the shape a real backend would return, so MSW handlers and the eventual API converge on the same contract.

This RFC defines the canonical Zod schemas, the role-gating matrix, and four worked example queries against the Bridgewater Flats fixture.

---

## 2. Design principles

1. **One Deal, many lenses.** A single canonical `Deal` document is the source of truth. Persona-specific views are derived by a `view(deal, viewer)` projection, not by storing per-persona copies.
2. **Visibility is a property of the data, not the route.** Every gateable field carries a `visibility: Role[]` annotation. Routes call a projection function; they do not duplicate role logic.
3. **Stages are open enums on data, not state machines.** A document's `stage` is metadata. The Deal's `currentStage` is a pointer. Transitions are not modeled in v1 (the PRD does not require state-machine enforcement, and the prototype walks a single deal forward narratively).
4. **Schemas are derived types, never hand-written.** All TypeScript types are `z.infer<typeof Schema>`. No parallel `interface` definitions.
5. **AI Agent Actions are append-only audit trail.** Sponsor can approve/reject an action; the action's `status` mutates, but the action record is never deleted.
6. **No backend, real shape.** The MSW handler returns a `Deal` object as if from `GET /api/deals/:id`. The projection happens on the client (since there is no server). When a backend ships, the projection moves server-side; the schema does not change.

---

## 3. Entity catalogue

The deal graph has Deal at center. Eleven entities; one is the root, six are owned by Deal (composition), four are referenced by Deal (relations to long-lived independent records).

```
                  ┌─────────────┐
                  │   Property  │  (1:1 owned)
                  └──────┬──────┘
                         │
              ┌──────────┴──────────┐
              │                     │
   ┌──────────▼────────┐   ┌────────▼───────────┐
   │      Party        │   │     Document       │
   │   (1:N owned,     │   │   (1:N owned,      │
   │   typed by role)  │   │  stage-grouped)    │
   └──────────┬────────┘   └────────┬───────────┘
              │                     │
              │     ┌───────────────┴───────────────┐
              │     │                               │
   ┌──────────▼─────▼────────┐         ┌───────────▼────────┐
   │         DEAL            │────────►│       Task         │
   │  (root; stage pointer;  │  1:N    │   (per-stage;      │
   │  visibility shell)      │  owned  │   assignee = Role) │
   └──────┬──────────────────┘         └────────────────────┘
          │
   ┌──────┴───────────┬──────────────────┬─────────────────────┐
   │                  │                  │                     │
┌──▼──────────┐  ┌────▼──────────┐  ┌────▼────────────┐  ┌─────▼──────────┐
│ SDAModel    │  │  Capital      │  │  AIAgentAction  │  │  Integration   │
│ (1:N owned, │  │  Commitment   │  │   (append-only  │  │   State        │
│ versioned;  │  │  (1:N owned,  │  │   audit trail)  │  │   (1:1 owned;  │
│ latest ptr) │  │  one per LP)  │  │                 │  │   sync status) │
└─────────────┘  └───────────────┘  └─────────────────┘  └────────────────┘
```

**Ownership semantics:**
- "Owned" — entity exists only in the context of a Deal; serialized as a nested array/object inside the Deal payload.
- "Referenced" — entity has its own canonical record; the Deal stores an ID. (None of the v1 entities are referenced — see "Future extension" §8.)

### 3.1 Role and Persona

Roles are explicit at the schema layer. Six roles, no fallthroughs.

```ts
// prototype/src/schemas/Role.ts
import { z } from "zod";

export const RoleSchema = z.enum([
  "sponsor",
  "lp",
  "broker",
  "lender",
  "attorney",
  "title",
]);
export type Role = z.infer<typeof RoleSchema>;

// A Viewer is the identity that the projection runs against.
// In the prototype, this comes from a "view as" role-switcher; in production it'd be the session.
export const ViewerSchema = z.object({
  role: RoleSchema,
  partyId: z.string().uuid(), // resolves to a Party on the deal; for LP, gates per-LP data
});
export type Viewer = z.infer<typeof ViewerSchema>;
```

### 3.2 Property

```ts
// prototype/src/schemas/Property.ts
import { z } from "zod";

export const PropertyConditionSchema = z.enum([
  "excellent", "good", "fair", "poor",
]);

export const PropertySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),                         // "Bridgewater Flats"
  addressLine1: z.string(),
  addressLine2: z.string().optional(),
  city: z.string(),
  state: z.string().length(2),              // "OK"
  postalCode: z.string(),
  market: z.string(),                       // "Oklahoma City, OK"
  submarket: z.string().optional(),
  propertyType: z.enum(["multifamily", "office", "retail", "industrial", "mixed-use"]),
  units: z.number().int().positive(),       // 60
  yearBuilt: z.number().int().min(1800).max(2100),
  condition: PropertyConditionSchema,
  // Snapshot fields — point-in-time at deal acquisition. Live rent roll comes from Yardi integration.
  currentAvgRent: z.number().nonnegative(), // 875
  marketAvgRent: z.number().nonnegative(),  // 1052
  occupancyPct: z.number().min(0).max(1),   // 0.94
});
export type Property = z.infer<typeof PropertySchema>;
```

**Visibility:** Property is visible to all roles. Address-level data is not gated.

### 3.3 Party

A Party represents a person+firm in a specific role on this deal. The same individual can be a Party on multiple deals; the Party record is per-deal.

```ts
// prototype/src/schemas/Party.ts
import { z } from "zod";
import { RoleSchema } from "./Role";

export const PartySchema = z.object({
  id: z.string().uuid(),
  role: RoleSchema,
  personName: z.string(),          // "Marcus Delgado"
  firmName: z.string(),            // "Westbridge Capital Partners LLC"
  email: z.string().email(),
  phone: z.string().optional(),
  // Sponsor-only metadata
  isCoSponsor: z.boolean().default(false),  // true for Ironbridge
  gpEquitySharePct: z.number().min(0).max(1).optional(), // 0.70 for Westbridge, 0.30 for Ironbridge
  // LP-only metadata — see CapitalCommitment for $ amounts and KYC; Party is just the identity
});
export type Party = z.infer<typeof PartySchema>;
```

**Visibility:** All Parties are visible to all roles by default (you can see who is on the deal). The LP role list is visible only to Sponsor (see Capital Commitment §3.6).

**Design note:** We considered modeling Party as a normalized entity with cross-deal continuity (one `Marcus Delgado` record). For the prototype this is over-engineering — Sponsor is the only viewer with multi-deal context and we have one deal. If multi-deal becomes real, lift Party to a referenced entity with `partyRefId`.

### 3.4 Document

Documents are the highest-traffic entity. They are stage-grouped, version-tracked, and persona-gated.

```ts
// prototype/src/schemas/Document.ts
import { z } from "zod";
import { RoleSchema } from "./Role";

export const StageSchema = z.enum([
  "sourcing", "loi", "dd", "closing", "asset-mgmt", "exit",
]);
export type Stage = z.infer<typeof StageSchema>;

export const DocumentCategorySchema = z.enum([
  // Sourcing / Underwriting
  "offering-memorandum", "rent-roll", "t12", "sda-model", "comp-set",
  // LOI / Closing legal
  "loi", "psa", "psa-redline", "amendment", "deed",
  // DD
  "inspection", "phase-i-environmental", "phase-ii-environmental",
  "survey", "appraisal",
  // Lender
  "lender-term-sheet", "loan-commitment", "loan-docs", "guarantor-package",
  // Title
  "title-commitment", "title-policy", "tax-cert", "wire-instructions",
  // Capital raise
  "ppm", "subscription-agreement", "capital-call-notice", "k1",
  // Asset mgmt
  "settlement-statement", "coi", "operating-report", "covenant-cert",
  // Catch-all
  "other",
]);

export const DocumentVersionSchema = z.object({
  versionNumber: z.number().int().positive(),
  uploadedAt: z.string().datetime(),
  uploadedByPartyId: z.string().uuid(),
  filename: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  isSigned: z.boolean().default(false),                   // signed via DocuSign
  signedAt: z.string().datetime().optional(),
  signatureProvider: z.literal("docusign").optional(),    // extensible
});

export const DocumentSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  category: DocumentCategorySchema,
  stage: StageSchema,                                     // grouping bucket
  title: z.string(),                                      // "Bridgewater Flats PSA"
  // Visibility: which roles see this document AT ALL. If your role is not in this array,
  // the document is hidden — not redacted, not greyed out, not present at all.
  visibility: z.array(RoleSchema).min(1),
  // For LP-specific docs (capital call notice for Sunrise, K-1 for Ridgemont), narrow further:
  visibleToPartyIds: z.array(z.string().uuid()).optional(),
  versions: z.array(DocumentVersionSchema).min(1),
  // Latest version is versions[versions.length - 1]; signed version may be earlier.
  // Convenience accessors derived in selector, not stored.
});
export type Document = z.infer<typeof DocumentSchema>;
```

**Key design choices:**
- `visibility` is an array of roles — additive, not subtractive. Default-deny.
- `visibleToPartyIds` narrows further for LP-personal docs (Sarah's K-1 is `visibility: ["lp", "sponsor"]` AND `visibleToPartyIds: [sarahPartyId, sponsorPartyId]`). Sponsor always sees all LP-personal docs because Sponsor is the issuer.
- Versions are append-only. "Latest" is the last element; "signed" is the latest with `isSigned: true`. Two distinct accessors, because Attorney cares about signed and everyone else cares about latest (see persona quirks in `personas.md`).

### 3.5 Task

Tasks are the actionable workstream backbone. Every Task lives in a stage, has an assignee role, and has a due date.

```ts
// prototype/src/schemas/Task.ts
import { z } from "zod";
import { StageSchema } from "./Document";
import { RoleSchema } from "./Role";

export const TaskStatusSchema = z.enum([
  "todo", "in-progress", "blocked", "done", "skipped",
]);

export const TaskSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  stage: StageSchema,
  title: z.string(),                              // "Order Phase I environmental"
  description: z.string().optional(),
  assigneeRole: RoleSchema,                       // role-typed; resolved to a specific Party at runtime
  assigneePartyId: z.string().uuid().optional(),  // specific assignment within the role
  status: TaskStatusSchema,
  dueDate: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  // Visibility mirrors Document — explicit role list
  visibility: z.array(RoleSchema).min(1),
  // Task may produce/consume documents
  outputDocumentIds: z.array(z.string().uuid()).default([]),
});
export type Task = z.infer<typeof TaskSchema>;
```

**Design note:** `assigneeRole` is mandatory; `assigneePartyId` is optional. This lets us seed tasks like "Sponsor to approve SDA v3" without specifying which Sponsor when there's a co-GP. Resolution to a specific Party is a UI concern.

### 3.6 Capital Commitment

One row per LP. The most heavily gated entity — Sponsor sees all rows; each LP sees only their own row.

```ts
// prototype/src/schemas/CapitalCommitment.ts
import { z } from "zod";

export const CommitmentStatusSchema = z.enum([
  "not-contacted", "pitched", "soft-circle", "hard-commit",
  "subscription-signed", "funded", "withdrawn",
]);

export const KycStatusSchema = z.enum([
  "todo", "in-review", "passed", "rejected",
]);

export const CapitalCallSchema = z.object({
  id: z.string().uuid(),
  callDate: z.string().datetime(),
  amount: z.number().positive(),
  dueDate: z.string().datetime(),
  fundedAt: z.string().datetime().optional(),
  wireConfirmation: z.string().optional(),
});

export const DistributionSchema = z.object({
  id: z.string().uuid(),
  distributionDate: z.string().datetime(),
  amount: z.number().positive(),
  type: z.enum(["preferred-return", "return-of-capital", "promote", "sale-proceeds"]),
  wireConfirmation: z.string().optional(),
});

export const CapitalCommitmentSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  lpPartyId: z.string().uuid(),                       // FK to Party with role: "lp"
  committedAmount: z.number().positive(),             // 800000 for Sunrise
  status: CommitmentStatusSchema,
  kycStatus: KycStatusSchema,
  kycExternalRef: z.string().optional(),              // outbound link to third-party KYC service
  pitchedAt: z.string().datetime().optional(),
  softCircledAt: z.string().datetime().optional(),
  hardCommittedAt: z.string().datetime().optional(),
  subscriptionSignedAt: z.string().datetime().optional(),
  fundedAt: z.string().datetime().optional(),
  capitalCalls: z.array(CapitalCallSchema).default([]),
  distributions: z.array(DistributionSchema).default([]),
  k1DocumentIds: z.array(z.string().uuid()).default([]), // Documents with category: "k1"
});
export type CapitalCommitment = z.infer<typeof CapitalCommitmentSchema>;
```

**Visibility (enforced by projection, see §5):**
- Sponsor sees the full array.
- LP sees the single row where `lpPartyId === viewer.partyId`. Empty array otherwise.
- Broker, Lender, Attorney, Title see nothing — the field is omitted entirely from the projected response.

### 3.7 SDA Model

The underwriting model — versioned, with inputs and outputs snapshotted per version.

```ts
// prototype/src/schemas/SDAModel.ts
import { z } from "zod";

export const SDAScenarioSchema = z.enum(["base", "bull", "bear"]);

export const SDAInputsSchema = z.object({
  acquisitionPrice: z.number().positive(),
  units: z.number().int().positive(),
  asIsNoi: z.number(),
  stabilizedNoi: z.number(),
  exitCapRate: z.number().min(0).max(1),
  ltvPct: z.number().min(0).max(1),
  interestRatePct: z.number().min(0).max(1),
  amortYears: z.number().int().positive(),
  termYears: z.number().int().positive(),
  preferredReturnPct: z.number().min(0).max(1),
  promotePct: z.number().min(0).max(1),
  holdYears: z.number().int().positive(),
  vacancyPct: z.number().min(0).max(1),
});

export const SDAOutputsSchema = z.object({
  entryCapRate: z.number(),
  exitPrice: z.number(),
  leveragedIrr: z.number(),
  equityMultiple: z.number(),
  averageCashOnCash: z.number(),
  stabilizedDscr: z.number(),
});

export const SDAVersionSchema = z.object({
  versionNumber: z.number().int().positive(),  // v1, v2, ... v30
  scenario: SDAScenarioSchema,
  createdAt: z.string().datetime(),
  createdByPartyId: z.string().uuid(),
  notes: z.string().optional(),
  inputs: SDAInputsSchema,
  outputs: SDAOutputsSchema,
  // Lender-specific delta. If a lender's UW differs from Sponsor's, store as a parallel record.
  isLenderUnderwriting: z.boolean().default(false),
});

export const SDAModelSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  activeVersionNumber: z.number().int().positive(),  // pointer to "current"
  versions: z.array(SDAVersionSchema).min(1),
});
export type SDAModel = z.infer<typeof SDAModelSchema>;
```

**Visibility:**
- Sponsor sees the full version history.
- Lender sees only versions where `isLenderUnderwriting === true` (their own UW) OR a sponsor-shared version flagged for the lender package (see Document.visibility for the SDA export PDF).
- LP, Broker, Attorney, Title see nothing. (LP sees offering numbers via PPM document; Broker sees marketing summary via OM.)

### 3.8 AI Agent Action

Append-only audit trail of every AI agent invocation.

```ts
// prototype/src/schemas/AIAgentAction.ts
import { z } from "zod";
import { StageSchema } from "./Document";

export const AgentNameSchema = z.enum([
  "underwriter-agent",
  "dd-agent",
  "capital-raise-agent",
  "lp-relations-agent",
  "closing-prep-agent",
]);

export const AgentActionStatusSchema = z.enum([
  "pending-approval", "approved", "rejected", "failed", "auto-applied",
]);

export const AIAgentActionSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  agentName: AgentNameSchema,
  stage: StageSchema,
  invokedAt: z.string().datetime(),
  invokedByPartyId: z.string().uuid(),     // who triggered it (usually Sponsor)
  inputSummary: z.string(),                // "OM: Bridgewater Crossing Apartments.pdf (2 pages)"
  inputDocumentIds: z.array(z.string().uuid()).default([]),
  outputSummary: z.string(),               // "Proposed SDA v1 with 5.00% entry cap, 14.2% IRR"
  outputDocumentIds: z.array(z.string().uuid()).default([]),
  status: AgentActionStatusSchema,
  approvedByPartyId: z.string().uuid().optional(),
  approvedAt: z.string().datetime().optional(),
  errorLog: z.string().optional(),
});
export type AIAgentAction = z.infer<typeof AIAgentActionSchema>;
```

**Visibility:** Sponsor sees all actions. Other personas see only actions whose `outputDocumentIds` contain a document visible to them (transitive visibility — surfaced in the audit trail only when consequential output is shared). The "Show me the deal audit trail" query is Sponsor-only.

### 3.9 IntegrationState

Per-deal sync status for each external tool. Detailed in [integration-boundaries-rfc.md](./integration-boundaries-rfc.md); inlined here as a Deal-owned entity.

```ts
// prototype/src/schemas/IntegrationState.ts
import { z } from "zod";

export const IntegrationSyncSchema = z.object({
  lastSyncedAt: z.string().datetime().optional(),
  status: z.enum(["ok", "stale", "error", "not-configured"]),
  errorMessage: z.string().optional(),
});

export const IntegrationStateSchema = z.object({
  yardi: IntegrationSyncSchema,           // rent roll, expenses
  appfolio: IntegrationSyncSchema,        // cap table, distributions
  docusign: IntegrationSyncSchema,        // signature webhooks
  calendarFeed: IntegrationSyncSchema,    // iCal milestone export
  kyc: IntegrationSyncSchema,             // outbound link only; status reflects manual review
});
export type IntegrationState = z.infer<typeof IntegrationStateSchema>;
```

### 3.10 Deal (root)

The composition root.

```ts
// prototype/src/schemas/Deal.ts
import { z } from "zod";
import { PropertySchema } from "./Property";
import { PartySchema } from "./Party";
import { DocumentSchema, StageSchema } from "./Document";
import { TaskSchema } from "./Task";
import { CapitalCommitmentSchema } from "./CapitalCommitment";
import { SDAModelSchema } from "./SDAModel";
import { AIAgentActionSchema } from "./AIAgentAction";
import { IntegrationStateSchema } from "./IntegrationState";

export const DealStatusSchema = z.enum([
  "live", "closed-won", "closed-lost", "on-hold",
]);

export const DealSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),                                  // "Bridgewater Flats"
  status: DealStatusSchema,
  currentStage: StageSchema,
  acquisitionPrice: z.number().positive(),
  targetEquityRaise: z.number().nonnegative(),
  property: PropertySchema,
  parties: z.array(PartySchema).min(1),
  documents: z.array(DocumentSchema).default([]),
  tasks: z.array(TaskSchema).default([]),
  capitalCommitments: z.array(CapitalCommitmentSchema).default([]),
  sdaModel: SDAModelSchema,
  aiAgentActions: z.array(AIAgentActionSchema).default([]),
  integrations: IntegrationStateSchema,
  // Audit
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Deal = z.infer<typeof DealSchema>;
```

**Why composition over normalization for v1:**
- Single-deal prototype; no cross-deal joins.
- MSW handler returns the full Deal tree in one round-trip; matches a real GraphQL/REST aggregate endpoint.
- Reduces selector complexity for the engineer — no `useDocuments(dealId)` orchestration needed beyond projection.
- Trade-off: if Documents grow to 500+, the payload bloats. Mitigation: lazy-load via stage-scoped endpoint (`GET /api/deals/:id/documents?stage=dd`). Document this in P5b RFC as a future expansion.

---

## 4. Role-gating matrix

The contract. For every entity × role, the access level is one of: **R** (read, full), **R*** (read, role-scoped subset), **N** (none — field absent from projection).

| Entity / field group           | Sponsor | LP   | Broker | Lender | Attorney | Title |
|---|---|---|---|---|---|---|
| `Deal.id`, `name`, `status`, `currentStage` | R | R | R | R | R | R |
| `Deal.acquisitionPrice`        | R | R | R | R | R | R |
| `Deal.targetEquityRaise`       | R | R*¹ | N | N | N | N |
| `Property` (all fields)        | R | R | R | R | R | R |
| `Parties[]` — Sponsor + Co-GP  | R | R | R | R | R | R |
| `Parties[]` — Broker, Lender, Attorney, Title | R | N²  | R | R | R | R |
| `Parties[]` — LPs              | R | R*³ | N | N | N | N |
| `Documents` — OM, market summary | R | R | R | R | R | R |
| `Documents` — LOI, PSA, amendments | R | N | R | R | R | R |
| `Documents` — DD reports (inspection, environmental, survey, appraisal) | R | N | R | R | R*⁴ | R*⁵ |
| `Documents` — lender package (term sheet, loan commitment, loan docs, guarantor) | R | N | N | R | R*⁶ | N |
| `Documents` — title package (title commitment, policy, tax cert, wire instructions) | R | N | N | R*⁶ | R | R |
| `Documents` — PPM, subscription, capital call, K-1 | R | R*⁷ | N | N | R*⁸ | N |
| `Documents` — settlement statement, COI | R | R | N | R | R | R |
| `Documents` — operating reports, covenant certificates | R | R*⁹ | N | R*¹⁰ | N | N |
| `Tasks` — Sponsor-owned | R | N | N | N | N | N |
| `Tasks` — Broker-owned | R | N | R | N | N | N |
| `Tasks` — Lender-owned | R | N | N | R | N | N |
| `Tasks` — Attorney-owned (closing checklist) | R | N | N | N | R | R*¹¹ |
| `Tasks` — Title-owned | R | N | N | N | R*¹¹ | R |
| `CapitalCommitments[]` — full ledger | R | N | N | N | N | N |
| `CapitalCommitments[]` — own row only | R | R*³ | N | N | N | N |
| `SDAModel` — all versions (Sponsor UW) | R | N | N | N | N | N |
| `SDAModel` — lender-flagged versions | R | N | N | R*¹² | N | N |
| `AIAgentActions[]` — full audit trail | R | N | N | N | N | N |
| `AIAgentActions[]` — consequential-only | R | R*¹³ | R*¹³ | R*¹³ | R*¹³ | R*¹³ |
| `IntegrationState` (sync timestamps) | R | N | N | N | N | N |

**Footnotes:**
- ¹ LP sees the offering total but not the live tally of who has committed; Capital Raise tab shows "$X raised of $Y target" but not per-LP breakdown.
- ² LP sees Sponsor + Co-GP (their counterparties) but not the operating team (Broker/Lender/Attorney/Title) — those parties are deal-room internals.
- ³ LP sees only their own Party row in the LP list AND only their own CapitalCommitment row. Other LPs are absent from the projection.
- ⁴ Attorney sees DD reports relevant to PSA negotiation (environmental, survey, title-affecting findings); not the full inspection if Sponsor narrows visibility.
- ⁵ Title sees survey and title-related DD only. Inspection and environmental are out of scope.
- ⁶ "Cross-readers": Attorney needs lender docs to draft PSA against; Lender needs the title commitment to confirm loan conditions. Both are explicit in document.visibility.
- ⁷ LP sees the PPM and subscription agreement (their offering doc) and capital-call/K-1 docs scoped to their own commitment via `visibleToPartyIds`.
- ⁸ Attorney drafts the PPM/subscription template; sees the boilerplate, not LP-personalized copies.
- ⁹ LP sees the quarterly operating report (sponsor curates a sanitized version) — gated by document.visibility, not by entity-level rule.
- ¹⁰ Lender sees covenant compliance reports; not full operating reports unless Sponsor shares.
- ¹¹ Attorney and Title each see the other's tasks in the Closing tab as a coordination signal, but cannot modify.
- ¹² Lender's own UW version. Berkadia's underwriting numbers are not the same as Sponsor's; both live as SDAVersions on the same SDAModel, distinguished by `isLenderUnderwriting`.
- ¹³ Non-Sponsor roles see an AI Agent Action only when it produced a document they have access to. Audit trail "summary" surfaces; full input/output details are Sponsor-only.

---

## 5. Projection — how the matrix becomes code

A single pure function turns the canonical Deal into a persona-projected DTO. Schemas are declarative; the projection is the enforcement layer.

```ts
// prototype/src/lib/projectDeal.ts
import { Deal } from "@/schemas/Deal";
import { Viewer } from "@/schemas/Role";

export function projectDeal(deal: Deal, viewer: Viewer): ProjectedDeal {
  return {
    id: deal.id,
    name: deal.name,
    status: deal.status,
    currentStage: deal.currentStage,
    acquisitionPrice: deal.acquisitionPrice,
    targetEquityRaise: viewer.role === "broker" || viewer.role === "lender"
      || viewer.role === "attorney" || viewer.role === "title"
      ? undefined : deal.targetEquityRaise,
    property: deal.property,
    parties: filterParties(deal.parties, viewer),
    documents: deal.documents.filter(d => isDocumentVisible(d, viewer)),
    tasks: deal.tasks.filter(t => t.visibility.includes(viewer.role)),
    capitalCommitments: filterCapitalCommitments(deal.capitalCommitments, viewer),
    sdaModel: filterSDAModel(deal.sdaModel, viewer),
    aiAgentActions: filterAgentActions(deal.aiAgentActions, deal.documents, viewer),
    integrations: viewer.role === "sponsor" ? deal.integrations : undefined,
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };
}

function isDocumentVisible(d: Document, v: Viewer): boolean {
  if (!d.visibility.includes(v.role)) return false;
  if (d.visibleToPartyIds && !d.visibleToPartyIds.includes(v.partyId)) return false;
  return true;
}
```

**Why a single projection function:** it's the one place to audit visibility behavior. Reviewer (architect) can review one file to verify gating. Component code never touches role logic.

**The ProjectedDeal type** is `z.infer<typeof DealSchema>` with the gated fields narrowed to optional. We export a separate `ProjectedDealSchema` that mirrors `DealSchema` but with the optionality — used to validate MSW responses on the client.

---

## 6. Worked example queries

All four queries operate against the Bridgewater Flats fixture as defined in [`product/strategy/canonical-deal.md`](../../product/strategy/canonical-deal.md). Fixture IDs are illustrative.

### Query 1: "Show me LP Sarah's view of Bridgewater Flats"

**Sarah Chen** is the contact at Sunrise Capital Partners (Party id `lp-sunrise`, role `lp`, $800,000 commitment).

```ts
const viewer: Viewer = { role: "lp", partyId: "party-sunrise" };
const projected = projectDeal(bridgewaterFlats, viewer);
```

**What she sees:**

| Field | Value |
|---|---|
| `name`, `status`, `currentStage`, `acquisitionPrice` | "Bridgewater Flats" / "live" / "dd" / $10,000,000 |
| `property` | Full record (60 units, OKC, 1994, value-add) |
| `parties` | Sponsor (Marcus Delgado / Westbridge), Co-Sponsor (Jennifer Holt / Ironbridge), her own Party row |
| `documents` | OM (LP-facing), PPM, her subscription agreement, her capital call notice, her K-1 (when issued), quarterly operating report, settlement statement (post-close), COI |
| `tasks` | None (LP has no tasks in the deal-room) |
| `capitalCommitments` | One row: `{ lpPartyId: "party-sunrise", committedAmount: 800000, status: "hard-commit", ... }` |
| `sdaModel` | `undefined` (gated out) |
| `aiAgentActions` | Only actions that produced a document she has access to (e.g., LP Relations Agent's quarterly report draft) |
| `integrations` | `undefined` (gated out) |

**What she does NOT see:**
- Other LPs (Chen Family, Harrington, Patel, Ridgemont) — not in `parties` array
- Their commitment amounts — not in `capitalCommitments` array
- Broker / Lender / Attorney / Title parties (their identities are deal-room internals)
- The SDA model, the DD documents (inspection, environmental), the lender term sheet, the PSA
- The full AI agent audit trail
- Sponsor's view of `targetEquityRaise` aggregate roll-up details

### Query 2: "Show me Broker Ryan's view of Bridgewater Flats"

**Ryan Castellano** at Marcus & Millichap (Party id `party-broker-ryan`, role `broker`).

```ts
const viewer: Viewer = { role: "broker", partyId: "party-broker-ryan" };
const projected = projectDeal(bridgewaterFlats, viewer);
```

**What he sees:**

| Field | Value |
|---|---|
| `name`, `status`, `currentStage`, `acquisitionPrice` | Visible |
| `targetEquityRaise` | `undefined` (gated out) |
| `property` | Full record |
| `parties` | Sponsor, Co-Sponsor, Broker (himself), Lender, Attorney, Title — but NO LPs |
| `documents` | OM (he produced it), LOI, PSA + redlines, seller-delivered DD docs (rent roll, T-12), survey, appraisal, settlement statement at close |
| `tasks` | Broker-assigned tasks: "Confirm seller deposit", "Coordinate inspector access", "Forward title commitment to attorney" |
| `capitalCommitments` | `[]` (empty — gated out) |
| `sdaModel` | `undefined` (gated out) |
| `aiAgentActions` | Only actions producing documents he has access to |
| `integrations` | `undefined` |

**Key omissions:** Capital raise data (he has no idea who the LPs are or how much was raised), SDA underwriting (he doesn't see Sponsor's IRR projections), Investor Portal updates, K-1s.

### Query 3: "Show me Lender Berkadia's view of Bridgewater Flats"

**Sarah Okafor** at Berkadia (Party id `party-lender-okafor`, role `lender`).

```ts
const viewer: Viewer = { role: "lender", partyId: "party-lender-okafor" };
const projected = projectDeal(bridgewaterFlats, viewer);
```

**What she sees:**

| Field | Value |
|---|---|
| `name`, `status`, `currentStage`, `acquisitionPrice` | Visible |
| `property` | Full record (drives appraisal underwriting) |
| `parties` | Sponsor, Co-Sponsor, Broker, Lender (herself), Attorney, Title — NO LPs |
| `documents` | "Lender package" subset: T-12, rent roll, PSA, inspection, Phase I, survey, title commitment, lender term sheet, loan commitment, guarantor package, appraisal, COI, covenant certificates (asset-mgmt phase) |
| `tasks` | Lender-assigned tasks: "Issue term sheet", "Order appraisal", "Final loan commitment by 11/18", "Quarterly covenant review" |
| `capitalCommitments` | `[]` |
| `sdaModel.versions` | Only versions where `isLenderUnderwriting === true` — Berkadia's own underwriting (e.g., stabilized DSCR 1.38x) |
| `aiAgentActions` | Consequential subset |
| `integrations` | `undefined` |

**Key omissions:** Capital raise (private to Sponsor), Sponsor's full SDA version history (she sees only her own UW number), LP K-1s.

### Query 4: "Show me the deal audit trail"

This is a Sponsor-only query — Marcus Delgado (Party id `party-sponsor-delgado`, role `sponsor`).

```ts
const viewer: Viewer = { role: "sponsor", partyId: "party-sponsor-delgado" };
const projected = projectDeal(bridgewaterFlats, viewer);
const auditTrail = projected.aiAgentActions
  ?.sort((a, b) => a.invokedAt.localeCompare(b.invokedAt));
```

**What the audit trail shows (chronological):**

| Date | Agent | Stage | Input | Output | Status |
|---|---|---|---|---|---|
| 2025-09-16 09:14 | underwriter-agent | sourcing | OM PDF (M&M) | Proposed SDA v1: 5.00% entry cap, 14.2% IRR | approved (Delgado, 2025-09-16) |
| 2025-09-23 15:42 | underwriter-agent | sourcing | Rent roll + T-12 from broker | SDA v2: revised opex assumptions | approved |
| 2025-10-22 11:08 | underwriter-agent | loi | Seller-confirmed financials | SDA v3 (post-LOI) | approved |
| 2025-10-30 08:55 | dd-agent | dd | Inspection PCA + Phase I ESA | DD summary; risk: Roof (medium), Environmental (low) | pending-approval |
| 2025-11-04 14:22 | capital-raise-agent | loi | LP roster + check sizes | Offering summary draft | approved |
| 2025-11-10 10:30 | dd-agent | dd | Updated rent roll (DD batch 2) | DD summary v2; flagged $42K T-12 variance | approved |
| 2025-11-19 16:45 | underwriter-agent | dd | Berkadia term sheet | SDA v4 (final loan terms) | approved |
| 2026-01-15 09:00 | lp-relations-agent | asset-mgmt | Q4 operating data | LP quarterly report draft | pending-approval |

Sponsor can drill into each action to see `inputDocumentIds`, `outputDocumentIds`, and approve/reject pending ones.

---

## 7. Trade-offs considered

| Decision | Option A | Option B | Chosen | Rationale |
|---|---|---|---|---|
| **Composition vs. normalization** | Nested Deal payload (current) | Normalized entities + ID joins | A | Single-deal prototype, MSW returns full tree, no cross-deal joins; lift to normalized when multi-deal lands |
| **Visibility on entity vs. on route** | Per-entity `visibility[]` field + projection (current) | Route-level guards | A | Co-locates rule with data; one projection function is the audit surface; component code role-agnostic |
| **Stage as enum vs. state machine** | Open enum on `currentStage` + per-doc/task `stage` (current) | XState machine with transitions | A | PRD doesn't require transition enforcement; deal walks forward narratively in prototype; state machine is over-design for v1 |
| **SDA versions: separate entity vs. nested array** | Nested `versions[]` in SDAModel (current) | Each version a top-level entity | A | Always loaded together; "version history" UI iterates versions; nesting avoids fan-out queries |
| **AI Agent Actions: append-only vs. mutable** | Append-only with status field (current) | Mutable with edit history | A | Audit trail integrity; pattern-match with how a real system would log; status change is the only mutation needed |
| **LP visibility on commitments: own-row vs. aggregate** | Own row only + aggregate target (current) | Pseudonymized full ledger | A | Matches persona quirk — LPs care about their own check + total raise progress; cross-LP visibility is a privacy concern Sponsors will not want |
| **Documents: visibility array vs. ACL graph** | Role array + optional partyId narrow (current) | Per-document per-party ACL | A | Roles cover 95% of cases; partyId narrow handles LP-personal docs; ACL is over-engineering for prototype |
| **Lender underwriting: flagged version vs. separate model** | `isLenderUnderwriting` flag on SDAVersion (current) | Parallel `LenderSDAModel` entity | A | Underwriting is conceptually one model with different perspectives; flag keeps query simple; engineer filters by flag |
| **Party scoped per-deal vs. cross-deal** | Per-deal Party records (current) | Normalized Party entity with deal-link | A | Prototype is single-deal; persona-quirk that same individual appears on multiple deals is a v2 concern |
| **Projection: client-side vs. server-side** | Client-side `projectDeal()` (current) | MSW handler does the projection | A (with note) | Engineer can inspect full Deal in DevTools to debug visibility bugs; in production this moves server-side without schema change |

---

## 8. Unhappy paths

| Path | What happens | How handled |
|---|---|---|
| **Empty LP roster** | Deal exists but no LPs yet (early sourcing) | `capitalCommitments: []`. UI shows "No LPs added yet" empty state on Capital Raise tab. |
| **LP withdraws before funding** | `status: "withdrawn"` on their commitment row | Row remains in ledger (audit); aggregate raise tally subtracts. Document `visibleToPartyIds` retained so they keep access to their own historical subscription doc. |
| **Document with empty visibility array** | Schema rejects (`z.array(RoleSchema).min(1)`) | MSW handler / Sponsor upload UI cannot construct such a document; Zod parse fails at boundary. |
| **LP views a document they used to have access to (e.g., declined later)** | Sponsor narrows `visibility` post-decline | Document disappears from LP's projection; archived in Sponsor's view. No "you were denied" message — silent omission. |
| **Race: two SDA versions submitted concurrently** | Two `versionNumber` values clash | v1 prototype: no concurrent writes; MSW handler assigns monotonically. Document for v2: needs server-side version assignment. |
| **AI Agent fails mid-action** | `status: "failed"`, `errorLog` populated | Visible to Sponsor in audit trail; not surfaced to other personas (no consequential output). |
| **Sponsor switches "view as" to LP role mid-edit** | Edit controls render based on viewer role | Projection is read-only; "view as" mode disables write actions in the UI shell. Pure preview. |
| **Lender's UW conflicts with Sponsor's** | Two SDA versions, different `isLenderUnderwriting` flags | Both stored; UI surfaces side-by-side comparison in Underwriting tab (Sponsor-only). Lender sees their own. No reconciliation logic. |
| **Capital Commitment without KYC** | `kycStatus: "todo"` while `status: "hard-commit"` | UI warns Sponsor: "KYC required before funding" — soft warning, not schema-enforced (KYC happens outside system). |
| **Document version where `isSigned` regresses** | A later version is unsigned but an earlier was signed (PSA redline reopened) | Schema allows it. Attorney UI shows "Latest unsigned, last signed: v3" — two pointers. |
| **Party referenced in Task but Party doesn't exist on Deal** | `assigneePartyId` orphan | Schema does not enforce relational integrity. MSW seed must be self-consistent; add a fixture validation test (§9). |
| **LP-personal document with no `visibleToPartyIds`** | Capital call notice without scoping → all LPs see it | Convention check in MSW seed test: capital-call / k1 / subscription docs MUST have `visibleToPartyIds`. Enforced by fixture test, not schema (some LP-facing docs are broadcast). |

---

## 9. Fixture and validation

Bridgewater Flats lives as a single TypeScript module exporting a `Deal` object that parses cleanly against `DealSchema`.

```
prototype/src/mocks/fixtures/bridgewater-flats.ts
```

**Required fixture tests** (Vitest):
- `bridgewater-flats parses against DealSchema` — top-level schema validation.
- `every Task.assigneePartyId resolves to a Party.id on the Deal` — relational integrity.
- `every Document with visibleToPartyIds has those IDs in Deal.parties` — relational integrity.
- `every CapitalCommitment.lpPartyId resolves to a Party with role: "lp"` — type consistency.
- `every AIAgentAction.inputDocumentIds and outputDocumentIds resolve to Documents on the Deal` — relational integrity.
- `numbers match canonical-deal.md sanity reference` — acquisition price, LP totals, DSCR, etc.

**Projection tests:**
- `projectDeal(bridgewater, lpSarahViewer) hides other LPs from parties array`
- `projectDeal(bridgewater, lpSarahViewer) includes exactly one CapitalCommitment`
- `projectDeal(bridgewater, brokerRyanViewer) returns capitalCommitments: []`
- `projectDeal(bridgewater, lenderBerkadiaViewer) sdaModel.versions all have isLenderUnderwriting`
- `projectDeal(bridgewater, sponsorViewer) returns the full integrations record`
- Snapshot tests for each persona's projected output (regression detection on visibility changes).

---

## 10. File layout

```
prototype/src/
├── schemas/
│   ├── Role.ts
│   ├── Property.ts
│   ├── Party.ts
│   ├── Document.ts
│   ├── Task.ts
│   ├── CapitalCommitment.ts
│   ├── SDAModel.ts
│   ├── AIAgentAction.ts
│   ├── IntegrationState.ts
│   ├── Deal.ts
│   └── index.ts              # barrel — re-exports all schemas and types
├── lib/
│   ├── projectDeal.ts        # the projection function
│   └── projectDeal.test.ts   # visibility regression tests
├── mocks/
│   ├── fixtures/
│   │   └── bridgewater-flats.ts
│   └── handlers/
│       └── deals.ts          # GET /api/deals/:id returns the full Deal
```

---

## 11. Migration / rollout (prototype context)

This is the first data model in the codebase — no migration. Establishment steps:

1. Land Zod schemas (§3) first; verify all parse against fixture (§9 tests).
2. Land `projectDeal` (§5) with projection tests (§9).
3. MSW handler returns the raw Deal; client calls `projectDeal` after fetch.
4. When a real backend ships: move `projectDeal` to the server, return ProjectedDeal directly. Schema files remain unchanged.

**Backward compat:** N/A — greenfield.

**Schema-evolution conventions to set now:**
- Adding a new role: extend `RoleSchema` enum, update visibility arrays on existing fixtures, update §4 matrix, add projection rule.
- Adding a new entity: prefer composition under `Deal` until cross-deal need emerges.
- Renaming a field: changesets in this RFC's appendix (don't silently rename — break consumers loudly).

---

## 12. Open questions for reviewer

1. **Is the single `Deal` payload going to be too heavy at scale?** With 500+ documents on a closed deal, the projection still includes them all. Likely a non-issue for v1 (Bridgewater has ~40 documents at peak) but flag for the multi-deal phase.
2. **Should `Tasks.visibility` be derivable from `assigneeRole` rather than explicit?** Currently both exist — risk of drift. Argument for explicit: a closing checklist item assigned to Attorney is also visible to Title for coordination. Argument for derived: less surface area for bugs. Lean explicit; revisit if drift bites.
3. **Should AIAgentAction track partial output (streaming) or only completed runs?** v1 ships completed-only. If we add live streaming previews, schema needs a `partialOutput` field. Defer.
4. **Co-GP economics — modeled where?** Westbridge 70% / Ironbridge 30% split lives on `Party.gpEquitySharePct` for now. If the prototype needs to render a full waterfall, that's a v2 entity (`DealEconomics` with promote tiers).
5. **LP "deal update" notes from Sponsor — entity?** Not modeled yet. Likely a `DealUpdate` entity with `visibility: ["sponsor", "lp"]`, scoped by `visibleToPartyIds`. Add when Investor Portal P10 ships if needed.

---

## 13. Sign-off checklist

- [ ] Schema files compile and parse the Bridgewater Flats fixture.
- [ ] Role-gating matrix covers every entity × every role.
- [ ] Four example queries produce the documented projections.
- [ ] Unhappy paths each have a documented handling.
- [ ] Reviewer (architect) confirms: no race conditions in v1 read flow; multi-persona read gating is enforced at one chokepoint (`projectDeal`); MSW mock is feasible from this shape.
- [ ] Cross-linked from `engineering/rfcs/integration-boundaries-rfc.md` (P5b) for IntegrationState.
- [ ] `feature-index.yaml` updated with `eng-rfc` entry under `prototype.vertical-slice-prototype`.
