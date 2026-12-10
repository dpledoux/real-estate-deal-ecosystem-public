---
title: Vertical-Slice Prototype — Engineering Plan
phase: P10
status: ready-for-execution
created: 2026-05-25
owner: frontend-engineer
prd_refs:
  - product/prds/vertical-slice-prd.md (P4)
rfc_refs:
  - engineering/rfcs/data-model-rfc.md (P5)
  - engineering/rfcs/integration-boundaries-rfc.md
design_refs:
  - design/design-system.html (P6)
  - design/mockups/dd-stage-mockup.html (P7)
canonical_deal: bridgewater-flats
---

# Vertical-Slice Prototype — Engineering Plan

## Overview

This plan translates the master PRD (P4), data model RFC (P5), and design system (P6) into a numbered, code-ready implementation path. The frontend-engineer agent executes tasks sequentially, starting at Task 0.1. Each task lists what to build, inputs (files to reference), outputs (files/components that exist after), and a verification signal.

**Stack:** React 18 + Vite + TanStack Query + TanStack Router + TypeScript (strict) + Zod + Tailwind v4 + shadcn/ui v4 + MSW 2.x.

**Key constraints:**
- All data is MSW-mocked — no real backend exists in P10.
- Design system tokens are Tailwind CSS custom properties (`--color-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--duration-*`, `--font-*`). No hardcoded values.
- Role-gating is enforced at the data layer via `projectDeal(deal, viewer)` (see P5 RFC §Role projection). Components never branch on persona.
- The Deal page is the primary container; all stages (Sourcing, LOI, DD, Closing, Capital Raise, Investor Portal, AM, Exit) are tabs/panels within it.
- Bridgewater Flats is the canonical deal — all fixtures, party names, and document names anchor to it.

**Sequencing logic:**
- P10.0 (scaffold + chrome) is hard-blocking for every subsequent task — do not start P10.1 until 0.1–0.7 verify green.
- P10.1 (DD stage) is the highest-priority deep-build; it establishes the 3-pane pattern reused by Closing and Capital Raise.
- P10.2–P10.6 are templated stages — same shape, different content. They can be parallelized across multiple engineer sessions once P10.1 lands.
- Cross-cutting concerns (X.1–X.4) layer in continuously; they are not a final phase.

---

## P10.0 — Scaffold + chrome (Week 1, blocking all downstream work)

### Task 0.1: Vite + React + TypeScript scaffold

**What to build:** A fresh Vite React-TS project under `prototype/` with all runtime dependencies installed and strict TypeScript enabled.

**Inputs:**
- `CLAUDE.md` (root) — stack conventions
- `engineering/CLAUDE.md` — TypeScript conventions (no inline imports, exhaustive switches)

**Steps:**
- [ ] `npm create vite@latest prototype -- --template react-ts`
- [ ] `cd prototype && npm install @tanstack/react-query @tanstack/react-router zod msw@2`
- [ ] `npx shadcn@latest init` (Tailwind v4 preset)
- [ ] Edit `prototype/tsconfig.json` — set `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`
- [ ] Add scripts: `dev`, `build`, `typecheck` (`tsc --noEmit`), `lint`

**Outputs:**
- `prototype/` directory with package.json, vite.config.ts, tsconfig.json
- `npm run dev` serves at `http://localhost:5173`

**Verification:** `npm run dev` boots without errors; `npm run typecheck` exits 0; visiting localhost:5173 shows the default Vite + React page.

---

### Task 0.2: Design system tokens as Tailwind CSS

**What to build:** Port the design-system.html token catalog into Tailwind v4 CSS variables consumed by every component.

**Inputs:**
- `design/design-system.html` (P6) — token definitions (extract `:root { --... }` block)

**Steps:**
- [ ] Create `prototype/src/styles/tokens.css` containing all `--color-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--duration-*`, `--font-*` custom properties
- [ ] Create `prototype/src/styles/globals.css` that imports `tokens.css` and Tailwind base/components/utilities
- [ ] Import `globals.css` from `src/main.tsx`
- [ ] Add persona color tokens: `--color-sponsor`, `--color-lp-investor`, `--color-broker`, `--color-lender`, `--color-attorney`, `--color-title`
- [ ] Add semantic tokens: `--color-success`, `--color-warn`, `--color-danger`, `--color-border-soft`

**Outputs:**
- `prototype/src/styles/tokens.css`
- `prototype/src/styles/globals.css`

**Verification:** Open DevTools on running app, inspect `<html>` element, confirm all tokens resolve to non-empty values. No console errors.

---

### Task 0.3: Deal page shell + layout

**What to build:** Top-level `DealPage` container with header chrome and tab navigation skeleton.

**Inputs:**
- `design/design-system.html` § deal-page-chrome
- `design/mockups/dd-stage-mockup.html` § header

**Steps:**
- [ ] Create `prototype/src/pages/DealPage.tsx`
- [ ] Layout: `<header>` (chrome: deal name, address, stage indicator slot, persona switcher slot) + `<nav>` (tabs) + `<main>` (outlet for tab content)
- [ ] Tabs: Overview | Underwriting | DD | Closing | Capital Raise | Investor Portal
- [ ] Use Tailwind utilities + token variables (no hardcoded colors)

**Outputs:**
- `prototype/src/pages/DealPage.tsx`

**Verification:** Render `<DealPage />` (no router yet); page shows header + tab strip + empty main; tabs are clickable elements (no nav behavior yet); no console errors.

---

### Task 0.4: Persona switcher + global context

**What to build:** A 6-button switcher that updates a global `PersonaContext` consumed by the data layer for role-gating.

**Inputs:**
- `engineering/rfcs/data-model-rfc.md` § Viewer schema (P5)
- `design/design-system.html` § persona color tokens

**Steps:**
- [ ] Create `prototype/src/context/PersonaContext.tsx` exporting `PersonaProvider` + `usePersona()` hook
- [ ] Define Zod schema `ViewerSchema` (persona enum + optional partyId) — derive TS type via `z.infer`
- [ ] Create `prototype/src/components/PersonaSwitcher.tsx` with 6 buttons (Sponsor, LP Investor, Broker, Lender, Attorney, Title)
- [ ] LP button opens a sub-select for which LP (5 LPs in Bridgewater fixture)
- [ ] Each button's active state uses its persona token color
- [ ] Mount `<PersonaSwitcher />` inside `DealPage` header chrome
- [ ] Default viewer: Sponsor

**Outputs:**
- `prototype/src/context/PersonaContext.tsx`
- `prototype/src/components/PersonaSwitcher.tsx`
- `prototype/src/schemas/viewer.ts`

**Verification:** Clicking each persona button updates active state (visible style change); React DevTools shows `PersonaContext` value updates. Switching to LP shows sub-select; selecting an LP updates `partyId`.

---

### Task 0.5: Stage indicator strip

**What to build:** Horizontal `Sourcing → LOI → DD → Closing → AM → Exit` progress strip.

**Inputs:**
- `design/design-system.html` § stage-indicator component
- `engineering/rfcs/data-model-rfc.md` § Stage enum

**Steps:**
- [ ] Create `prototype/src/components/StageIndicator.tsx`
- [ ] Props: `stages: Stage[]`, `currentStage: Stage`
- [ ] Current stage highlighted with current persona's accent color (via `usePersona`), completed stages use `--color-text-muted`, future stages use `--color-border-soft`
- [ ] Hardcode `currentStage = "DD"` for Bridgewater Flats in P10
- [ ] Mount inside `DealPage` header chrome

**Outputs:**
- `prototype/src/components/StageIndicator.tsx`

**Verification:** Strip renders with DD highlighted; switching personas in PersonaSwitcher changes the highlight color of the DD pill.

---

### Task 0.6: TanStack Router setup + deal routing

**What to build:** Routes for deal + nested stage tabs; tab clicks navigate via router.

**Inputs:** Task 0.3 output (`DealPage`)

**Steps:**
- [ ] Configure TanStack Router in `prototype/src/router.tsx`
- [ ] Routes:
  - `/deal/$dealId` → `DealPage` (redirects to `/dd` if no child)
  - `/deal/$dealId/overview`
  - `/deal/$dealId/underwriting`
  - `/deal/$dealId/dd`
  - `/deal/$dealId/closing`
  - `/deal/$dealId/capital-raise`
  - `/deal/$dealId/investor-portal`
- [ ] Each tab renders a placeholder `<StagePlaceholder name="DD" />` component
- [ ] Hardcode `dealId = "bridgewater-flats"` in app entry; redirect `/` → `/deal/bridgewater-flats/dd`
- [ ] Tabs in `DealPage` use `<Link>` from TanStack Router; active tab styled via `data-status="active"`

**Outputs:**
- `prototype/src/router.tsx`
- `prototype/src/components/StagePlaceholder.tsx`
- Updated `prototype/src/main.tsx` (mount RouterProvider)

**Verification:** All 6 stage URLs respond; clicking tabs updates URL + active state; browser back/forward works.

---

### Task 0.7: MSW mock setup + canonical fixtures

**What to build:** MSW 2.x server with three handlers returning Zod-validated mock data for Bridgewater Flats.

**Inputs:**
- `engineering/rfcs/data-model-rfc.md` (P5) — Deal, Document, Task schemas
- `design/mockups/dd-stage-mockup.html` (P7) — 13 documents, blocking items list

**Steps:**
- [ ] Create `prototype/src/schemas/` — Zod schemas for `Deal`, `Document`, `Task`, `Party`, `Stage`, `Persona`
- [ ] Create `prototype/src/mocks/fixtures/bridgewater-flats.ts` — canonical deal object
- [ ] Create `prototype/src/mocks/fixtures/documents.ts` — 13 documents across 5 categories (Inspection, Environmental, Financial, Legal, PSA versions)
- [ ] Create `prototype/src/mocks/fixtures/tasks.ts` — blocking items + tasks
- [ ] Create `prototype/src/mocks/handlers/deals.ts`:
  - `GET /api/deals/bridgewater-flats` → `DealSchema.parse(fixture)`
  - `GET /api/deals/bridgewater-flats/documents` → `z.array(DocumentSchema).parse(fixtures)`
  - `GET /api/deals/bridgewater-flats/tasks` → `z.array(TaskSchema).parse(fixtures)`
- [ ] Create `prototype/src/mocks/browser.ts` (worker setup)
- [ ] Run `npx msw init public/` to install service worker
- [ ] Conditionally start MSW in `src/main.tsx` (only in dev) BEFORE `ReactDOM.createRoot`
- [ ] Add `QueryClientProvider` from TanStack Query

**Outputs:**
- `prototype/src/schemas/` (deal.ts, document.ts, task.ts, party.ts, viewer.ts)
- `prototype/src/mocks/` (browser.ts, handlers/deals.ts, fixtures/*.ts)
- `prototype/public/mockServiceWorker.js`

**Verification:** DevTools Network tab shows `/api/deals/bridgewater-flats` returns 200 with JSON body matching schema; in console, `await fetch('/api/deals/bridgewater-flats').then(r => r.json())` returns the fixture; no Zod parse errors.

---

## P10.1 — DD stage (highest priority, establishes 3-pane pattern)

### Task 1.1: Document vault component (left pane)

**What to build:** Collapsible grouped list of all DD documents.

**Inputs:**
- `design/mockups/dd-stage-mockup.html` — left pane
- Task 0.7 — `GET /api/deals/{dealId}/documents`

**Steps:**
- [ ] Create `prototype/src/features/dd/DocumentVault.tsx`
- [ ] Structure: 5 collapsible category groups (Inspection, Environmental, Financial, Legal, PSA versions)
- [ ] Each `<DocumentItem>` shows: filename, signed/draft badge, version number when present
- [ ] `useQuery({ queryKey: ['deal', dealId, 'documents'], queryFn: fetchDocuments })`
- [ ] Selected doc state lifted to parent `DDStage` (Task 1.4) via prop callback
- [ ] Selection emits `selectedDocumentId` upward

**Outputs:**
- `prototype/src/features/dd/DocumentVault.tsx`
- `prototype/src/features/dd/DocumentItem.tsx`
- `prototype/src/api/documents.ts` (fetch helper)

**Verification:** All 13 docs render under correct categories; badges visible; clicking a doc calls the parent callback (verify via React DevTools or temporary `console.log`).

---

### Task 1.2: Document preview + AI summary (center pane)

**What to build:** Preview pane showing selected document, AI summary, and risk flags.

**Inputs:**
- `design/mockups/dd-stage-mockup.html` — center pane
- Document fixtures include `aiSummary: { summary: string; riskFlags: RiskFlag[] }`

**Steps:**
- [ ] Create `prototype/src/features/dd/DocumentPreview.tsx`
- [ ] Display: title, status badges, AI summary box (icon + text), risk flag chips, document body excerpt, action buttons (`Download`, `Share`, `Compare versions`)
- [ ] Risk flag chips colored via `--color-warn` and `--color-danger`
- [ ] If no document selected, show empty state with prompt "Select a document from the vault"

**Outputs:**
- `prototype/src/features/dd/DocumentPreview.tsx`

**Verification:** Clicking different docs in vault updates preview; AI summary renders; risk chips display correct semantic color; empty state shows on first load.

---

### Task 1.3: Blocking items (right pane)

**What to build:** Right pane listing blocking items contextual to the selected document.

**Inputs:**
- `design/mockups/dd-stage-mockup.html` — right pane
- Task 0.7 — tasks fixture

**Steps:**
- [ ] Create `prototype/src/features/dd/BlockingItems.tsx`
- [ ] Filter tasks by `task.relatedDocumentId === selectedDocumentId`
- [ ] Each row: status pill (overdue/on-track/done), title, assigned persona icon, owner name, due date
- [ ] Overdue rows use `--color-danger` background + bold weight
- [ ] On-track rows use `--color-success` accent stripe

**Outputs:**
- `prototype/src/features/dd/BlockingItems.tsx`

**Verification:** Blocking items list updates when doc selection changes; overdue and on-track rows are visually distinct; empty state shown when selected doc has no related tasks.

---

### Task 1.4: DD tab assembly + 3-pane layout

**What to build:** Compose vault, preview, blocking items into the canonical 3-pane DD layout.

**Inputs:** Tasks 1.1, 1.2, 1.3

**Steps:**
- [ ] Create `prototype/src/pages/DDStage.tsx`
- [ ] Layout grid: `grid-cols-[320px_1fr_360px]` with `height: calc(100vh - var(--chrome-height))`
- [ ] Manage `selectedDocumentId` state at this level; pass down to children
- [ ] Wire `DDStage` into router (replace placeholder from Task 0.6)

**Outputs:**
- `prototype/src/pages/DDStage.tsx`
- Updated `prototype/src/router.tsx`

**Verification:** Navigate to `/deal/bridgewater-flats/dd`; all 3 panes render side-by-side; selecting a doc updates center and right panes simultaneously.

---

### Task 1.5: Persona gating for DD (`projectDealForDd`)

**What to build:** Pure function that filters the deal/documents/tasks based on the current viewer.

**Inputs:**
- `engineering/rfcs/data-model-rfc.md` § Role projection (P5)
- Task 0.4 — `usePersona`

**Steps:**
- [ ] Create `prototype/src/domain/projectDealForDd.ts`
- [ ] Function signature: `projectDealForDd(input: { documents: Document[]; tasks: Task[] }, viewer: Viewer) => { documents: Document[]; tasks: Task[] }`
- [ ] Apply visibility rules per RFC: filter `documents` by `document.visibility.includes(viewer.persona)`; filter `tasks` similarly
- [ ] Apply projection in `DDStage` BEFORE passing data to child components — children stay persona-unaware
- [ ] Unit test (Vitest): each persona returns expected subset for Bridgewater fixture

**Outputs:**
- `prototype/src/domain/projectDealForDd.ts`
- `prototype/src/domain/projectDealForDd.test.ts`

**Verification:**
- Switch personas in switcher; document vault count changes correctly (e.g., Broker hides lender docs, Attorney hides capital-raise docs).
- `npm run test` passes the projection unit tests.
- React DevTools shows child components receive different `documents` arrays per persona.

---

## P10.2–P10.6 — Remaining stages (templated)

Each stage follows the P10.1 pattern: stage-specific components → MSW handler → persona gating → router wiring → QA gate. Reuse the 3-pane shell where the content shape permits; deviate when the design system specifies a different layout.

### P10.2 — Underwriting

**Components:**
- [ ] `prototype/src/features/underwriting/SDAModelViewer.tsx` — read-only model display (inputs, outputs, assumptions)
- [ ] `prototype/src/features/underwriting/UnderwritingToggle.tsx` — switch between Sponsor's UW and Lender's UW
- [ ] `prototype/src/features/underwriting/VersionHistory.tsx` — list of v1–v3 with timestamps + author
- [ ] `prototype/src/pages/UnderwritingStage.tsx` — composition

**Fixtures:** Add 3 UW model versions to Bridgewater fixture (sponsor + lender variants).

**MSW handlers:** `GET /api/deals/:dealId/underwriting` → returns versioned models array.

**Persona gating:** Lender sees its own UW + Sponsor's; Sponsor sees its own + Lender's; LP/Broker/Attorney/Title see Sponsor's read-only summary only.

**Verification:** Toggle switches between sponsor/lender UW; version history shows 3 entries; LP view shows summary card without raw model.

---

### P10.3 — Capital Raise

**Components:**
- [ ] `prototype/src/features/capital-raise/CommitmentTable.tsx` — 5 LP rows with status badges
- [ ] `prototype/src/features/capital-raise/CommitmentProgress.tsx` — progress bar (committed / target)
- [ ] `prototype/src/features/capital-raise/CapitalCallButton.tsx` — mock action (no payment)
- [ ] `prototype/src/pages/CapitalRaiseStage.tsx`

**Fixtures:** 5 LPs with varying commitment status (committed, pending, declined).

**MSW handlers:** `GET /api/deals/:dealId/commitments`; `POST /api/deals/:dealId/capital-calls` (mock, returns 201).

**Persona gating:** Sponsor sees all LPs; each LP sees only their own commitment; Broker/Lender/Attorney/Title cannot see this tab (route returns 403-style empty state).

**Verification:** Progress bar reflects fixture totals; capital call button shows toast; LP persona only shows their row.

---

### P10.4 — Closing

**Components:**
- [ ] `prototype/src/features/closing/ClosingChecklist.tsx` — items grouped by persona-owner (attorney, title, lender)
- [ ] `prototype/src/features/closing/MilestoneStrip.tsx` — key dates (PSA signed, financing commitment, closing date)
- [ ] `prototype/src/features/closing/ClosingDocs.tsx` — vault filtered to closing-stage docs only
- [ ] `prototype/src/pages/ClosingStage.tsx`

**Fixtures:** Closing checklist with ~15 items grouped by owner persona; 4 closing-specific documents.

**MSW handlers:** `GET /api/deals/:dealId/closing-checklist`; `PATCH /api/deals/:dealId/closing-checklist/:itemId` (toggle done).

**Persona gating:** Attorney + Title + Lender see their owned items as actionable; other personas see all items read-only.

**Verification:** Checkbox toggles persist within session; persona view shows correct owner groupings; closing date milestone highlighted.

---

### P10.5 — Sourcing + LOI

**Components:**
- [ ] `prototype/src/features/sourcing/PropertySummary.tsx`
- [ ] `prototype/src/features/sourcing/OMUploadArea.tsx` (mock dropzone, no real upload)
- [ ] `prototype/src/features/loi/LOICard.tsx` — draft/sent/signed badges, offer terms
- [ ] `prototype/src/features/loi/LOITimeline.tsx`
- [ ] `prototype/src/pages/SourcingLOIStage.tsx`

**Fixtures:** 1 signed LOI for Bridgewater; OM placeholder file metadata.

**MSW handlers:** `GET /api/deals/:dealId/loi`; `POST /api/deals/:dealId/om` (mock 201).

**Persona gating:** Sponsor + Broker see full LOI; LP sees status only; Attorney/Title/Lender see signed LOI when stage is past LOI.

**Verification:** LOI card shows correct stage badge; mock upload accepts a drop event without crashing.

---

### P10.6 — Asset Management + Exit

**Components:**
- [ ] `prototype/src/features/am/NOITracker.tsx` — read-only chart placeholder + table
- [ ] `prototype/src/features/am/CovenantCompliance.tsx` — pass/fail list
- [ ] `prototype/src/features/exit/SaleChecklist.tsx`
- [ ] `prototype/src/features/exit/DistributionsPlaceholder.tsx`
- [ ] `prototype/src/pages/AMExitStage.tsx`

**Fixtures:** 12 months of NOI data; 4 covenants (3 passing, 1 warning); exit checklist with 8 items.

**MSW handlers:** `GET /api/deals/:dealId/asset-management`; `GET /api/deals/:dealId/exit`.

**Persona gating:** Sponsor + LP + Lender see AM data; Broker/Attorney/Title see read-only summary.

**Verification:** NOI table renders 12 months; covenant warning highlighted in `--color-warn`; LP view shows distribution placeholder.

---

## Cross-cutting concerns (apply continuously, not as a final phase)

### Task X.1: Error boundaries + error UI

**What to build:** Route-level error boundaries that surface user-friendly messages instead of white-screening.

**Steps:**
- [ ] Create `prototype/src/components/ErrorBoundary.tsx`
- [ ] Wrap each stage page in `<ErrorBoundary fallback={<StageError />} />`
- [ ] Log errors via `console.error` with stage tag for debugging
- [ ] Use TanStack Router's `errorComponent` for route-level errors (404, fetch fail)

**Verification:** Force a Zod parse error in a fixture; UI shows fallback instead of crashing.

---

### Task X.2: Loading states (skeleton loaders)

**What to build:** Skeleton placeholders matching the shape of each pane during fetch.

**Steps:**
- [ ] Create `prototype/src/components/Skeleton.tsx` (shadcn primitive)
- [ ] Each stage's primary container reads `query.isPending` and renders shape-matched skeletons
- [ ] Throttle network in MSW handlers (add `await delay(500)` in dev) to make skeletons visible

**Verification:** With network throttling, skeletons appear on first load and on persona switch (cache miss).

---

### Task X.3: Storybook fixtures

**What to build:** Storybook stories for every leaf component, covering default + persona variants + edge cases.

**Steps:**
- [ ] Add Storybook v8 to prototype
- [ ] Stories for `DocumentVault`, `DocumentPreview`, `BlockingItems`, `CommitmentTable`, `ClosingChecklist`, `StageIndicator`, `PersonaSwitcher`
- [ ] Each story: default (Sponsor view), each persona variant, empty state, error state, loading state
- [ ] Use fixtures from `prototype/src/mocks/fixtures/`

**Verification:** `npm run storybook` boots; every story renders without errors.

---

### Task X.4: Accessibility

**What to build:** ARIA labels, keyboard navigation, contrast verification.

**Steps:**
- [ ] All buttons have explicit `aria-label` when icon-only
- [ ] Tabs use `role="tablist"` / `role="tab"` / `role="tabpanel"` with `aria-controls` + `aria-selected`
- [ ] Persona switcher uses `role="radiogroup"`
- [ ] Tab/Enter/Escape keyboard nav works on all interactive elements
- [ ] Run `axe-core` audit against running app; resolve all violations

**Verification:** `npm run a11y` (or manual axe DevTools run) reports 0 violations on `/deal/bridgewater-flats/dd`; keyboard-only navigation can reach every interactive element.

---

## Dependency graph (which task blocks which)

```
0.1 → 0.2 → 0.3 → 0.4 → 0.5
                ↓
                0.6 → 0.7 → (P10.1, P10.2, ...)

P10.1 chain: 0.7 → 1.1 → 1.4
                   1.2 → 1.4
                   1.3 → 1.4
                   1.4 → 1.5

P10.2–P10.6: each depends on 0.7 + 1.5 (gating pattern established)

X.1, X.2: layer in after 0.7
X.3:      after each feature lands
X.4:      after each feature lands
```

---

## Checkpoint verification (after each stage completes)

1. **qa-tester agent** runs Playwright tests:
   - Golden path: Sponsor view loads stage, interacts with primary affordance
   - All persona views render without errors
   - Document/item selection works
2. **reviewer agent** checks:
   - No hardcoded color/spacing values (regex sweep)
   - All token usage resolves
   - No console errors or warnings
   - No `any` types; all data parsed through Zod
3. **feature-index.yaml** updated with stage's PRD → RFC → built-component mapping
4. **Screenshots** captured for each persona view of the stage (committed to `design/screenshots/p10/`)

---

## Out of scope for P10

- Real authentication (persona switcher is the auth surrogate)
- Real persistence (MSW only; refreshing the page resets state)
- Real 3P integrations (Yardi, DocuSign, Plaid, etc. — all stubbed)
- Mobile-first responsive (desktop-first; responsive iteration deferred)
- Performance optimization (lazy loading, code-splitting, virtualization — deferred to v2)
- Real document upload/storage (mock dropzones only)
- Real payment rails for capital calls (button is a no-op + toast)

---

## Unhappy paths the engineer must handle

| Scenario | Expected behavior |
|---|---|
| MSW handler returns malformed data | Zod parse error → ErrorBoundary fallback with "Could not load deal" |
| Persona switches mid-fetch | TanStack Query cancels stale fetch; new query keyed by viewer fires |
| User navigates to `/deal/unknown-deal/dd` | Router `errorComponent` shows "Deal not found" |
| LP selects themselves but partyId is missing from fixture | Switcher disables LP option or shows "No LP data" state |
| Document selected but related tasks query fails | Right pane shows "Could not load blocking items" inline; left + center unaffected |
| Persona has zero visible documents | Vault shows empty state with copy "No documents visible for this role" — never a blank pane |
| Tab content not yet implemented (during build) | Placeholder shows stage name + "Coming in P10.X" — never a white screen |

---

## Notes for the frontend-engineer agent

1. **Design system is the north star.** Every pixel of spacing/color/type resolves through a token. No hardcoded values. If a token is missing, add it to `tokens.css` and note it for the designer.
2. **Role-gating lives at the data layer.** Components are persona-unaware. They render whatever data they receive. Filtering happens in `projectDealFor*` functions before the data reaches the component.
3. **Bridgewater Flats is canonical.** All mock data references this deal. New fixtures use Bridgewater party names, document names, dates.
4. **Follow `P10:` comments in the DD mockup.** The mockup has explicit data-binding markers — wire them up exactly as marked.
5. **MSW handlers are the API contract.** The Zod schemas are the TypeScript source of truth. Hand-written types are forbidden; always `z.infer`.
6. **Engineering CLAUDE.md TS rules apply:** no inline imports; exhaustive `switch` over discriminated unions with `never` default.
7. **Stop and ask** if a task's verification signal cannot be met without inventing scope not in this plan. Push back to architect rather than expand silently.
