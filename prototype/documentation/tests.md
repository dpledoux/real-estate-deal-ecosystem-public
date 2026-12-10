# Test coverage register

Durable map of load-bearing rules → test status. A rule is **covered** only when a
test actually asserts it (cite the test); `proposed`/`none` are gaps, not coverage.

Status: **existing** (asserted today) · **proposed** (recommended, absent) · **none** (no test).
Type: **unit** (pure) · **integration-deterministic** (real wiring) → in the default CI gate ·
**guarded-live** / **manual** → out of the default gate.

## REA-50 — DS conformance: CapitalWaterfall

| Rule (acceptance criterion) | Status | Type | Test |
|---|---|---|---|
| AC1: hand-rolled Card/Badge/Money chrome replaced with `@rede/design-system` primitives | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "AC1: imports Card/Badge/MoneyFigure…" + "root [data-slot=card]…" + CardTitle/CardDescription/MoneyFigure slot tests |
| AC2: zero hardcoded color/size/spacing literals (no hex, no design-token raw px) | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "AC2: contains no hex color literals" + "AC2: design-sensitive props use CSS-var tokens, not raw px" |
| AC3: computed-style conformance test exists following NOITracker template | existing | unit | `CapitalWaterfall.conformance.test.tsx` (whole file; dual-mode classList + inline-var, mirrors `NOITracker.conformance.test.tsx`) |
| AC4: waterfall status uses DS Badge tones — no hand-rolled color logic | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "balanced…success-tone Badge" + "imbalanced…warn-tone Badge" |
| AC5: numeric formatting uses `lib/format.ts` helpers — not reimplemented | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "AC5: local formatCurrency/formatFullCurrency/pct helpers are GONE" + "AC5: numeric formatting delegates to @/lib/format" |
| AC6: no off-system components; DS-extension story filed if primitive absent | existing (sensor) | unit | `CapitalWaterfall.conformance.test.tsx` › seeded `it.fails` "bar segments use --ds-* persona namespace" (forward DS-extension sensor) |
| AC7a: existing behavior preserved (sponsor + lender projection shapes) | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "sponsor view shows individual LP lines…" + "lender view collapses equity to a single aggregate…" |
| AC7b: role-gating via projection only — no `viewer.role` branching | existing | unit | `CapitalWaterfall.conformance.test.tsx` › "AC7: component never branches on viewer.role" |

All rows are deterministic unit tests in the default CI gate. No `none`/`proposed`
rows for REA-50 → no coverage-gap cards enqueued.

---

## REA-51 — DS conformance: DDStage

Target package: `prototype`. Acceptance file:
`prototype/src/features/dd/DDStage.conformance.test.tsx` (DS gate ON for prototype).

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — DS `Card` primitive replaces hand-rolled equivalents | **existing** | integration-deterministic | `renders real DS <Card>s (data-slot=card + bg-card + rounded-xl)` + `renders the DocumentPreview as a DS <Card> once a document is selected` |
| AC1 — DS `Badge` primitive in use | **existing** | integration-deterministic | `renders DS <Badge>s with a persona tone + a semantic status tone` |
| AC1 — DS `Button` primitive in use | **existing** | integration-deterministic | `renders DS <Button> primitives (data-slot=button)` |
| AC2 — no hex color literals | **existing** | unit (static-source) | `has no hardcoded hex colors in any DD component` |
| AC2 — no `rgba(` literals | **existing** | unit (static-source) | `has no rgba() literals` |
| AC2 — no raw px font-size (except allow-listed display glyphs) | **existing** | unit (static-source) | `has no raw px font-size literals except the allow-listed display glyphs` |
| AC2 — no raw tokenizable px on spacing props | **existing** | unit (static-source) | `has no raw px on a SPACING property that maps to an existing --space-* token` |
| AC3 — conformance test file exists + runs green | **existing** | (the file itself) | whole `DDStage.conformance.test.tsx` suite — 17 pass / 1 expected-fail |
| AC4 — lender viewer sees a filtered, non-empty vault | **existing** | integration-deterministic | `AC4: lender viewer sees a filtered, NON-empty document vault` |
| AC4 — LP viewer triggers the empty state | **existing** | integration-deterministic | `AC4: LP viewer triggers the empty-state in BOTH the vault and blocking items` |
| AC4 — Next-Stage disabled when a task is incomplete | **existing** | integration-deterministic | `AC4: Next-Stage button is DISABLED while any blocking task is incomplete` |
| AC4 — enabled / ready when all tasks done/skipped | **existing** | integration-deterministic | `AC4: the all-complete state flips BlockingItems to its ready-to-proceed footer` (prop-driven `BlockingItems`; no live persona reaches all-done in the fixture) + `AC4: an incomplete task set keeps BlockingItems in its blocking footer` |
| AC4 — `hasRisk` doc renders `<Badge tone="danger">` | **existing** | integration-deterministic | `AC4: a hasRisk document renders a <Badge tone="danger"> in the preview` |
| AC4-gate — no `viewer.role` rendering branch in `dd/` source | **existing** | unit (static-source) | `uses no viewer.role as an element-hiding / return-null gate` |
| AC5 — all Card/Badge/Button imports from `@rede/design-system` | **existing** | unit (static-source) | `AC5: imports Card / Badge / Button only from @rede/design-system` |
| R1 regression — `data-ds-root` wrapper present (tones resolve) | **existing** | integration-deterministic | `carries a data-ds-root wrapper so DS --ds-* tones resolve` |
| Expected-failure sensor — DD glyph sizes tokenized once DS ships `--font-size-lg/xl/2xl` | **existing** (`it.fails`, red-on-main) | unit (static-source) | `EXPECTED-FAIL: DD glyph sizes are tokenized` |

**Notes / follow-ups (DS gap, not a test gap):**
- The "enabled-when-all-complete" half of AC4 is proven on the prop-driven `BlockingItems`
  primitive because the live Bridgewater Flats fixture has NO all-complete DD task set
  (every DD task is todo / in-progress / blocked). The DDStage button toggles
  `disabled={!allComplete}` off the same `isComplete` rule. A future fixture with an
  all-done DD stage would let this be asserted end-to-end through `DDStage` itself.
- The display-scale font sizes (14/16/40/48px) remain raw because `tokens.css` has no
  display type scale above `--font-size-base`. The `it.fails` sensor goes green when the
  DS grows `--font-size-lg/xl/2xl` — at which point tokenize the glyphs and remove the
  allow-list. This is a **design-system** change/story, not a prototype fix.

---

## REA-53 — DS conformance: SDAViewer

Target package: `prototype`. Acceptance file:
`prototype/src/features/underwriting/SDAViewer.conformance.test.tsx`.

| Rule (acceptance criterion) | Status | Type | Test |
|---|---|---|---|
| AC1: hand-rolled Card/Badge/Button chrome replaced with `@rede/design-system` primitives | **existing** | unit | `AC1: renders DS Card, Button, and Badge primitive slots` (asserts `[data-slot=card\|button\|badge]`) |
| AC2: zero hardcoded color/size/radius/spacing literals (no hex, no raw px font-size, no bare numeric font-weight) | **existing** | unit (static-source) | `AC2: contains no hex color literals` + `uses no raw px font-size literal` + `uses no raw numeric font-weight` |
| AC3: computed-style/box-model conformance test exists (NOITracker template) | **existing** | unit | whole file — DS primitive `data-slot`/`data-tone` conformance + source-introspection, mirroring `NOITracker`/`CapitalWaterfall` conformance suites |
| AC4: table/ledger status uses DS Badge tones (danger/success) | **existing** | unit | `a WEAK version … renders at least one danger-tone Badge` + `a STRONG version … renders a success-tone Badge and no inline hex` |
| AC5: numeric formatting uses `lib/format.ts` helpers — not reimplemented | **existing** | unit (static-source) | `imports from @/lib/format and uses formatRatio` + `does NOT reimplement a number formatter` (no `Intl.NumberFormat`, no `toFixed(2)+'x'`) |
| AC6a: all existing behavior preserved (single-tab collapse + multi-tab + tab switch) | **existing** | integration-deterministic | `a single visible tab collapses the tab chrome (no tablist)` + `three visible tabs render exactly three tabs, and the Inputs tab switches its panel` |
| AC6b: no `viewer.role` branching (projection is the only enforcement) | **existing** | unit (static-source) | `source contains no viewer.role access` (asserted against comment-stripped source) |
| Expected-failure sensor — highlight metric tokenized once DS ships `--font-size-lg/xl/2xl` | **existing** (`it.fails`, red-on-main) | unit (static-source) | `highlight metric should use a DS display-scale token once --font-size-lg/xl/2xl exists` |

All rows are deterministic and in the default CI gate. No `none`/`proposed` rows
for REA-53 → no coverage-gap cards enqueued.

**Deviation from the written test plan (recorded for traceability):** the plan's
Test 1 expected a `[data-slot="money-figure"]` primitive, but the SDAViewer renders
money/ratio values as `@/lib/format` TEXT inside DS chrome and never imports
`MoneyFigure`. The card's money/health DISPLAY primitive is the DS `Badge` (health
tones), so the acceptance test asserts `[data-slot="badge"]` in its place. Forcing a
`money-figure` assertion would produce a false failure against correct product code.

---

## REA-54 — DS conformance: CapitalRaiseStage

Target package: `prototype`. Acceptance file:
`prototype/src/features/capital-raise/CapitalRaiseStage.conformance.test.tsx` (DS gate ON).
18 pass / 1 expected-fail. Evidence: `.claude/logs/factory-evidence/REA-54.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — hand-rolled Card/Badge/Button/MoneyFigure replaced with DS primitives | **existing** | integration-deterministic + unit (static-source) | `LPCommitmentLedger renders Card + Badge + MoneyFigure slots`, `CapitalCallTracker renders Card + Badge + Button + MoneyFigure slots`, `OfferingDocuments renders Card + Badge + Button slots`, `AC1: DS Card/Badge/Button are imported AND used in JSX` |
| AC2 — zero hex color literals | **existing** | unit (static-source) | `AC2: no hex color literals (excluding &#NNN; char refs)` |
| AC2 — token positions use var() tokens, not raw px | **existing** | unit (static-source) | `AC2: fontSize/fontWeight/letterSpacing/gap/padding use tokens, not raw px` |
| AC3 — computed-style conformance test added (NOITracker template) | **existing** | (the file itself) | whole `CapitalRaiseStage.conformance.test.tsx` suite |
| AC4 — rows use DS Card + Badge tones; success | **existing** | integration-deterministic | `ledger status cells use only DS semantic/persona tones`, `capital-call status cells map pending→info, paid→success` |
| AC4 — danger tone for withdrawn commitment + overdue call | **existing** | integration-deterministic | `AC4: withdrawn commitment renders danger tone`, `AC4: overdue capital call renders danger tone` |
| AC5 — numeric formatting via lib/format.ts (not reimplemented) | **existing** | unit (static-source) | `AC5: no local formatUSD / formatPct function declarations remain` (asserts MoneyFigure + `@/lib/format` import) |
| AC6 — no off-system components (DS is the only primitive source) | **existing** | unit (static-source) | `AC6: no off-system UI primitive imports (DS is the only source)` |
| AC7 — behavior preserved; role-gating via projection only (no viewer.role branch) | **existing** | integration-deterministic + unit (static-source) | `sponsor ledger shows all LP rows + a total row`, `LP ledger shows the aggregate banner and no total row`, `AC7: viewer.role appears ONLY as resolvePersonaLabel(viewer.role)` |
| Expected-failure sensor — leaf tables migrate to a DS card-content scroll region | **existing** (`it.fails`, red-on-main) | integration-deterministic | `leaf tables wrap in a DS card-content scroll region (sensor for future DS table primitive)` |

**Notes:**
- AC6 ("file a DS-extension story before improvising") is enforced negatively: the test
  fails if any off-system primitive is imported. No DS extension was required — every
  needed primitive (Card/Badge/Button/MoneyFigure/EmptyState) already exists in
  `@rede/design-system`. The forward sensor stands in for the one not-yet-present pattern
  (a scrollable table-surface) and goes green when that DS primitive ships.
- All rows deterministic + in the default CI gate. No `none`/`proposed` rows → no
  coverage-gap cards enqueued.

---

## REA-56 — DS conformance: DocumentPreview

Target package: `prototype`. Acceptance file:
`prototype/src/features/dd/DocumentPreview.conformance.test.tsx` (DS gate ON).
16 pass / 1 expected-fail. Evidence: `.claude/logs/factory-evidence/REA-56.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — DS `Card` present in selected-doc state; absent in empty state | **existing** | integration-deterministic | `AC1: renders a DS Card when a document is provided; null when none` (`data-slot=card` present + absent) |
| AC2 — category Badge uses DS primitive + token colors (no hex/px) | **existing** | integration-deterministic | `AC2: category chip is a DS Badge using accent + caps tokens` (`data-slot=badge`, color=`var(--color-accent)`, letter-spacing=`var(--letter-spacing-caps)`) |
| AC3 — risk Badge `data-tone=danger` iff `hasRisk` | **existing** | integration-deterministic | `AC3: risk badge renders a danger-tone DS Badge only when hasRisk` (present when true, null when false) |
| AC3 — AI-summary Badge `data-tone=warn` iff `aiSummary` defined | **existing** | integration-deterministic | `AC4: AI-summary label renders a warn-tone DS Badge only when aiSummary set` (present when defined, null when undefined) |
| AC4 — zero raw numeric `fontWeight` (all `var(--…)`) | **existing** | unit (static-source) + integration | `AC4: every fontWeight is a var(--…) reference, never a numeric literal` + render checks on h2 title and empty title |
| AC5 — zero hex literals AND zero `rgba(` | **existing** | unit (static-source) | `contains no hex color literals` + `contains no rgba() literals` |
| AC6 — zero raw px `fontSize` outside allow-list {40px, 48px} | **existing** | unit (static-source) | `every raw px fontSize is an allow-listed display glyph (40px / 48px)` |
| AC7 — all DS imports from `@rede/design-system` only (no `@/components/ui/*`) | **existing** | unit (static-source) | `imports DS primitives from @rede/design-system and no @/components/ui shadow` |
| AC8 — no `viewer.role` / `viewer.` reference in source | **existing** | unit (static-source) | `never references a document viewer surface (this pane is the mock preview)` |
| AC8 — metadata grid still renders in selected state | **existing** | integration-deterministic | `AC8: metadata grid renders document detail in the selected state` (grid populated with all six labels + resolved name/filename) |
| AC8 — empty state still renders guidance copy | **existing** | integration-deterministic | `AC8: empty state renders guidance copy (no viewer-role branch)` |
| AC9 — `it.fails` sensor RED (display-scale gap) | **existing** (`it.fails`, red-on-main) | unit (static-source) | `DS gap: display-scale fontSize tokens not yet in tokens.css` — flips GREEN when DS ships `--font-size-display` scale |

**Notes:**
- The verifier added the two AC8 render rows (metadata grid + empty-state copy) to
  prove the `viewer.role` branch removal did not regress the surfaces that branch
  previously gated — the source-level "no viewer reference" check alone does not
  assert those surfaces still render.

---

## REA-58 — DS conformance: ClosingStage

Target package: `prototype`. Acceptance file:
`prototype/src/features/closing/ClosingStage.conformance.test.tsx` (DS gate ON).
30 pass / 1 expected-fail. Evidence: `.claude/logs/factory-evidence/REA-58.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — each closing leaf renders a DS `Card` + `Badge`, and DS `Button` toggles when editable | **existing** | integration-deterministic + unit (static-source) | `Closing leaves — DS primitive presence (AC1)` (4 leaves; the 3 list leaves assert toggles are absent while collapsed, then present after the `[aria-expanded]` row is clicked) + `every component imports from @rede/design-system (AC1)` |
| AC2a — zero hex color literals (HTML char-refs excepted) | **existing** | unit (static-source) | `contains no hex color literals (AC2a — HTML entities excepted)` |
| AC2b — every status chip maps to the documented DS Badge tone; all `[data-tone]` resolve to the DS semantic/persona set | **existing** | integration-deterministic | `ClosingChecklist … maps each checklist status to the documented Badge tone`, `LenderConditions … maps each condition status to the documented Badge tone`, `TitleStatus … maps the commitment status / each exception resolved-status to the documented Badge tone`, `RecordingTracker … success/danger milestone Badges`, `every rendered [data-tone] is a legal DS semantic/persona tone (AC2b)` |
| AC3 — computed-style/box-model conformance test exists (NOITracker template) | **existing** | (the file itself) | whole `ClosingStage.conformance.test.tsx` suite (jsdom asserts the stable DS `data-slot`/`data-tone` primitive contract, not CSS pixels — jsdom runs no CSS) |
| AC4a — leaf components never reference `viewer` (projection-only) | **existing** | unit (static-source) | `leaf components never reference \`viewer\` (AC4a — projection-only)`, `never branches on viewer.role (projection-only role gating)` |
| AC4b — `showFullExceptions` gate: attorney/title see full Schedule-B; lender/sponsor summary-only | **existing** | integration-deterministic | `projectDealForClosing — showFullExceptions gate (AC4b)` (4 roles) + `hides Schedule B exception rows when showFullExceptions is false` |
| AC5 — no off-system UI (no `@/components/ui`, radix, shadcn) | **existing** | unit (static-source) | `imports no off-system UI (AC5 — no @/components/ui, radix, shadcn)` |
| ARIA preservation — each section heading stays reachable as a level-3 heading after the Card/CardTitle swap | **existing** | integration-deterministic | `keeps the section heading reachable as a level-3 heading` (ClosingChecklist / LenderConditions / TitleStatus / RecordingTracker) |
| Empty-state — leaves render a DS `EmptyState` when no data is visible for the role | **existing** | integration-deterministic | `renders a DS EmptyState when no conditions / title commitment / recording status is visible` |
| Expected-failure sensor (AC6/AC3) — checklist progress bar migrates to a DS `Progress` primitive | **existing** (`it.fails`, red-on-main) | integration-deterministic | `ClosingChecklist progress bar exposes a DS [data-slot="progress"]` (still a hand-rolled `<div role="progressbar">`; flips green when the DS grows a Progress primitive) |

**Notes:**
- The 3 AC1 "Buttons when editable" assertions were repaired in this session: the DS
  status-toggle `Button`s only mount inside a per-row `{expanded && canUpdate}` block, so
  the original immediate `[data-slot="button"]` query returned `null`. The fix drives the
  real user interaction — assert toggles are absent while collapsed, click the
  `[aria-expanded]` row header, then assert the DS `Button`s appear. Test file only; no
  product code changed.
- All rows deterministic + in the default CI gate. No `none`/`proposed` rows → no
  coverage-gap cards enqueued.

---

## REA-57 — DS conformance: OfferingDocuments

Target package: `prototype`. Acceptance file (extends the REA-54 file):
`prototype/src/features/capital-raise/CapitalRaiseStage.conformance.test.tsx` (DS gate ON),
`describe('OfferingDocuments — REA-57 DS conformance')`.
28 pass / 1 expected-fail (suite total). Evidence: `.claude/logs/factory-evidence/REA-57.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — empty state uses DS `<EmptyState>` (`[data-slot="empty-state"]` + message visible) | **existing** | integration-deterministic + unit (static-source) | `AC1(render): empty state renders DS EmptyState slot with the message`, `AC1(source): imports EmptyState from DS and uses it in JSX` |
| AC2 — heading ARIA role preserved; native `<h3 data-slot="card-title">` | **existing** | integration-deterministic + unit (static-source) | `AC2(render): heading resolves by role and is an <h3>`, `AC2(source): heading is a native <h3> carrying data-slot="card-title"` |
| AC3 — dot-indicator column removed; status kept as `<Badge tone="success">current</Badge>` | **existing** | integration-deterministic + unit (static-source) | `AC3(render): current-version Badge still renders after dot-column removal`, `AC3(source): no dot indicators or currentDot/notCurrentDot styles` |
| AC4 — LP note gated to `canLpAct=true` | **existing** | integration-deterministic | `AC4: LP note visible only when canLpAct=true` |
| AC5 — E-Sign control doubly gated (`requiresESign && canLpAct`); LP sees current docs only | **existing** | integration-deterministic | `AC5: E-Sign button requires requiresESign=true AND canLpAct=true` |
| AC6 — Set Active gated (`!isCurrentVersion && canSponsorAct`) | **existing** | integration-deterministic | `AC6: Set Active requires isCurrentVersion=false AND canSponsorAct=true` |
| AC7 — no `viewer` reference in OfferingDocuments source | **existing** | unit (static-source) | `AC7(source): no viewer reference in source` |
| AC8 — existing conformance suite still green | **existing** | integration-deterministic + unit | whole `CapitalRaiseStage.conformance.test.tsx` suite (19 prior tests pass alongside the 9 new) |

**Notes:**
- AC5 carries a product-logic subtlety: the LP view filters to `isCurrentVersion` docs,
  so the e-sign fixture must be a *current* doc to be visible to an LP. The "E-Sign"
  substring also appears in the LP note `<p>`, so the assertion scopes to the E-Sign
  *control* inside `<table>`, not the bare substring.
- All rows deterministic + in the default CI gate. No `none`/`proposed` rows → no
  coverage-gap cards enqueued.

---

## REA-60 — DS conformance: ClosingChecklist + closing-stage leaves

Target package: `prototype`. Acceptance files:
`prototype/src/features/closing/ClosingChecklist.conformance.test.tsx` (DS gate ON) +
`prototype/src/lib/projectDealForClosing.test.ts` (AC6 enforcement surface).
Closing-feature subset: 31 pass / 1 expected-fail. Full prototype gate: 488 pass /
9 expected-fail, coverage thresholds met. Evidence: `.claude/logs/factory-evidence/REA-60.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — hand-rolled card/badge/button/avatar/tooltip replaced with DS primitives across all 5 closing files | **existing** | integration-deterministic + unit (static-source) | A: `ClosingChecklist renders Card + Badge + Progress + Button slots`, `LenderConditions/TitleStatus renders Card + Badge slots`, `RecordingTracker renders Card + Button slots`, `ClosingStage renders PersonaChip + EmptyState + footer Button`; D: `no off-system UI primitive imports` |
| AC2 — zero hex/rgba/numeric-fontWeight/raw-px design literals in the 4 leaves | **existing** | unit (static-source) | D: `no hex color literals`, `no rgba() literals`, `no numeric fontWeight literals`, `design-token positions never use raw px in the leaves` |
| AC3 — conformance test file exists at the spec path with sections A–F | **existing** | (the file itself) | whole `ClosingChecklist.conformance.test.tsx` suite (32 tests, A–F) |
| AC4 — DS `Progress` replaces inline progress bars; exported from `@rede/design-system` and used in ClosingChecklist | **existing** | integration-deterministic | A: `ClosingChecklist … Progress … slots` (`[data-slot=progress]` present); C: `Progress value reflects done/total ratio` (`aria-valuenow=50`). `Progress` exported from `@rede/design-system` (`design-system/src/index.ts`) |
| AC5 — badge tone maps correct (item / lender-condition / title statuses) | **existing** | integration-deterministic | B: `ClosingItemStatus → tone map (not-started has NO data-tone)`, `LenderConditionStatus → outstanding=danger/satisfied=success/waived=warn`, `TitleExceptionResolvedStatus → unresolved=danger/approved-*=info/waived=warn`, `TitleCommitmentStatus → issued=info/exceptions-pending=danger/clear=success`, `header blocked-count badge … danger` |
| AC6 — persona visibility preserved (each role's checklist/conditions/title/recording subset) | **existing** | integration-deterministic | `projectDealForClosing.test.ts` — per-role access, checklist visibility, lender conditions, title commitment, recording status, action flags, closing date (real projection, the enforcement surface); C: `ClosingStage NoAccess for LP, full stage for sponsor` |
| AC7 — role gating uses `projectDeal` projection only; no `viewer.role` branch in the 4 leaves | **existing** | unit (static-source) | D: `the 4 leaves never reference the viewer (projection-gated)`, `ClosingStage references viewer.role ONLY via resolvePersona* helpers` (no role→hex/style branch) |
| AC8 — every card title uses native `<h3 data-slot="card-title">`; `getByRole('heading')` → `tagName === 'H3'` | **existing** | integration-deterministic + unit (static-source) | E: `ClosingChecklist/LenderConditions/TitleStatus/RecordingTracker heading resolves by role and is an <h3>`; D: `the 4 leaves wrap chrome in a DS <Card> with native h3 data-slot="card-title"` |
| AC9 — conformance suite has sections A (primitives), B (tones), C (behavior), D (source invariants), E (heading role), F (forward sensor) | **existing** | (the file itself) | all six `describe` blocks present and green/expected-fail |
| Forward sensor — RecordingTracker rail migrates to a DS `[data-slot="timeline"]` primitive | **existing** (`it.fails`, red-on-main) | integration-deterministic | F: `RecordingTracker rail wraps in a DS [data-slot="timeline"] primitive` — flips green when the DS ships a Timeline primitive |

**Notes:**
- AC6 is asserted against the real `projectDealForClosing` projection (the only
  enforcement surface), not re-derived in the component — extracting role logic into the
  projection and testing it there is the correct integration test for `visibleTo`-style
  gating. The conformance file complements it at the render boundary (LP→NoAccess,
  sponsor→full stage).
- AC4's DS-extension half (`Progress`) required no new DS work — `Progress` already ships
  from `@rede/design-system`. The forward sensor (section F) stands in for the one
  not-yet-present primitive (a `Timeline` rail) and goes green when that DS primitive ships.
- All rows deterministic + in the default CI gate. No `none`/`proposed` rows for REA-60 →
  no coverage-gap cards enqueued.

---

## REA-64 — DS conformance: LenderConditions

Target package: `prototype`. Acceptance file:
`prototype/src/features/closing/LenderConditions.conformance.test.tsx` (DS gate ON).
21 passed + 1 expected-fail (22). Full closing suite 83 passed + 2 expected-fail (85),
typecheck + lint green. Evidence: `.claude/logs/factory-evidence/REA-64.json`.

This file adds the per-element inline-style token layer + the projection-gated edit
affordance, complementing the shared `ClosingChecklist.conformance.test.tsx` (primitives /
tones / heading role / source invariants) already covering LenderConditions.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — hand-rolled card/badge/button replaced with DS primitives (Card/CardContent/CardHeader/Badge/Button/EmptyState) | **existing** | integration-deterministic + unit (static-source) | B: `imports DS primitives from @rede/design-system`, `imports no off-system UI primitives`; C: `lender … sees DS Button update affordances` (`[data-slot=button]` ×3), `title/broker … DS EmptyState`; + `ClosingChecklist … LenderConditions renders Card + Badge slots` |
| AC2 — no hardcoded color/size/radius/spacing literals; every design position resolves to `var(--token)` | **existing** | integration-deterministic + unit (static-source) | A: per-element `el.style.*` equality for header / h3 / count / banner / column-headers / number / description / evidence-p / expanded-detail (each `=== 'var(--token)'`, none matches `^\d+px`/`#`); B: `no hex`, `no rgba()`, `no numeric fontWeight`, `no raw px in fontSize/letterSpacing` |
| AC3 — computed-style conformance test shipped at the spec path | **existing** | (the file itself) | whole `LenderConditions.conformance.test.tsx` suite (sections A–D) |
| AC4 — behavior preserved: lender full list + update buttons, sponsor/attorney read-only, title/broker empty; gated by props not `viewer.role` | **existing** | integration-deterministic + unit (static-source) | C: `lender (canUpdateConditions=true) sees DS Button update affordances` (aria-pressed on active), `clicking an update Button changes the rendered badge tone` (state mutates), `sponsor/attorney (false) … NO update Buttons`, `title/broker ([]) … DS EmptyState, never an error`; B: `never references the viewer (projection-gated)` |
| AC5 — no missing DS primitives improvised; blocking banner `role="alert"` + grid are documented intentional residuals | **existing** | unit (static-source) + integration-deterministic | B: `imports no off-system UI primitives`; A: `blocking banner uses DS danger color + font tokens` (token-styled `role="alert"`, no hex); D: forward sensor for the not-yet-present StatusPill |
| Forward sensor — status pill migrates to a DS `[data-slot="status-pill"]` primitive | **existing** (`it.fails`, red-on-main) | integration-deterministic | D: `LenderConditions status pill wraps in a DS [data-slot="status-pill"] primitive` — flips green when the DS ships a StatusPill |

**Notes:**
- AC4's role-gating is asserted at the render boundary against the `canUpdateConditions` /
  `conditions` props (the projection output), never `viewer.role`; the upstream
  `projectDealForClosing` projection is the enforcement surface tested in
  `projectDealForClosing.test.ts`. The 4 new C-section tests close the previously-untested
  *editable* branch (lender) — earlier suites only exercised read-only/empty paths.
- All rows deterministic + in the default CI gate. No `none`/`proposed` rows for REA-64 →
  no coverage-gap cards enqueued.

---

## REA-61 — DS conformance: SourcingStage

Target package: `prototype`. Acceptance file:
`prototype/src/features/sourcing/SourcingStage.conformance.test.tsx` (DS gate ON).
18 pass / 1 expected-fail (file total); full prototype suite 514 pass / 11 expected-fail
across 33 files; typecheck + lint green. Evidence: `.claude/logs/factory-evidence/REA-61.json`.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — hand-rolled card/badge/persona-chip/button replaced with DS primitives (`[data-slot]` present) | **existing** | integration-deterministic | group A › "renders Card, Badge, PersonaChip, and Button slots (full view)" + "the 'Viewing as' chip is a DS PersonaChip…" |
| AC2 — no hardcoded color/size/radius/spacing literals; DS tokens only | **existing** | integration-deterministic + unit (static-source) | group B › "stat tiles use DS surface + dim-text tokens, no px literals" + "stage heading font-size is a token"; group F › "contains no hex color literals" + "no remaining `\d+px` literals in style objects" |
| AC3 — computed-style conformance test exists (NOITracker template) | **existing** | integration-deterministic | whole `SourcingStage.conformance.test.tsx` file |
| AC4a — lp/lender summary roles: locked EmptyState shown, financial + OM sections absent | **existing** | integration-deterministic | group E › "summary roles (lp) see a locked EmptyState and NO financial/OM sections" + "summary roles (lender) see the locked notice and NO financial/OM sections" |
| AC4b — sponsor/broker full roles: Financial Snapshot + OM sections (+ Download OM button) shown | **existing** | integration-deterministic | group E › "full roles (sponsor) see the Financial Snapshot + Offering Memorandum sections" + "full roles (broker) see the Offering Memorandum download Button" |
| AC4c — disabled Prev button has `aria-disabled="true"` | **existing** | integration-deterministic | group D › "the Previous-Stage button stays disabled + aria-disabled" |
| AC4d — ARIA headings preserved (`h2` Sourcing, `h3` property name) across DS swap | **existing** | integration-deterministic | group D › "keeps the property name reachable as a level-3 heading" + "keeps the stage title reachable as a level-2 heading" |
| AC4e — role-gating via projection only; no `viewer.role ===` branch | **existing** | unit (static-source) | group F › "never branches on viewer.role (projection-only role gating)" |
| AC5 — DS had every primitive; no extension/new story; DS-only imports | **existing** | unit (static-source) | group F › "every component imports from @rede/design-system" + "sources every DS primitive name from @rede/design-system only" + "imports no off-system UI" |
| AC6 — prototype typecheck + lint + tests green | **existing** | integration-deterministic | full suite run (514 pass) + `tsc -b` + `eslint .` (see evidence file) |
| Forward sensor — property photos use a DS media-grid primitive | **existing (expected_failure)** | integration-deterministic | group G › seeded `it.fails` "property photos use a DS media primitive [data-slot]" — red-on-main; flips green when the DS grows a media-grid primitive (the model-upgrade / DS-extension signal). Do NOT fix. |

**Notes:**
- `projectDealForSourcing.ts` was confirmed NOT edited (not in the diff vs `main`) —
  the enforcement surface is untouched; role-gating is asserted via projection output only.
- All non-sensor rows are deterministic + in the default CI gate. No `none`/`proposed`
  rows → no coverage-gap cards enqueued.

## REA-63 — DS conformance: PropertyOverview

Target package: `prototype`. Acceptance file:
`prototype/src/features/sourcing/PropertyOverview.conformance.test.tsx` (DS gate ON).
19 pass / 1 expected-fail (file total); full prototype suite 533 pass / 12 expected-fail
across 34 files; typecheck + lint green. Evidence: `.claude/logs/factory-evidence/REA-63.json`.

jsdom note: the DS `Table` family is class-based (Tailwind, no inline styles), so DS-table
conformance is asserted via stable `data-slot` markers + structure (the established peer
pattern from REA-59 LPCommitmentLedger), and `element.style.*` token assertions are kept
only on the inline-styled survivors (upside cell, native headings).

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — rent-roll bare `<table>` rebuilt with DS Table family; 6 cols + upside conditional color (`--color-success` / `--color-text-muted`) unchanged | **existing** | integration-deterministic | group A › "renders DS Table family + Card + Badge slots…" + group B › "positive-upside cell uses the success color token" + "zero/negative-upside cell uses the muted text token" |
| AC2 — comparable-sales bare `<table>` rebuilt with DS Table family; 4 cols + formatting unchanged | **existing** | integration-deterministic | group A › "renders DS Table family…" (asserts 2 `[data-slot=table]`) + group E › "full view renders 2 DS tables…" |
| AC3 — no bare `<table>/<thead>/<tbody>/<tr>/<th>/<td>`; dead `styles.table/th/td` removed | **existing** | unit (static-source) | group F › "contains no bare HTML table elements" + "contains no dead styles.table / styles.th / styles.td references" |
| AC4 — no hardcoded color/size/radius/spacing literals; tokens only | **existing** | integration-deterministic + unit (static-source) | group B (h4/h5 use `var(--font-size-*)` tokens) + group C "Badge carries no inline hex" + group F "contains no hex color literals" |
| AC5 — conformance test asserts (a) DS `data-slot` on Table/Card/Badge/EmptyState, (b) token assertions vs DS real values, (c) section headings at correct ARIA levels | **existing** | integration-deterministic | group A (Table/Card/Badge slots) + group E (EmptyState slot) + group B (token values) + group D (h3/h4/h5 roles) |
| AC6 — persona-gating via `isFullView` projection field (never `viewer.role`): true → both tables; false → no tables + "Limited view" EmptyState | **existing** | integration-deterministic + unit (static-source) | group E › "full view renders 2 DS tables and no locked EmptyState" + "summary view renders 0 DS tables and a locked EmptyState"; group F › "never branches on viewer.role" |
| AC7 — ARIA heading roles preserved: property name `h3`, SectionCard titles `h4`, "Recent Comparable Sales" `h5`; none wrapped in `CardTitle` | **existing** | integration-deterministic | group D › "level-3 heading" + "level-4 heading" + "level-5 heading" |
| AC8 — existing behavior preserved: empty rentRoll renders no table; zero comps hides sub-heading + comps table | **existing** | integration-deterministic | group G › "empty rentRoll renders no rent-roll table" + "empty recentComps renders no comps table or h5" |
| AC9 — prototype typecheck + lint + tests green | **existing** | integration-deterministic | full suite run (533 pass) + `tsc -b` + `eslint .` (see evidence file) |
| Forward sensor — upside cell carries a DS `data-tone` marker (toned table-cell primitive) | **existing (expected_failure)** | integration-deterministic | group H › seeded `it.fails` "positive-upside cell carries a DS data-tone marker [DS-gap: no toned table-cell primitive yet]" — red-on-main; flips green when the DS grows a tone-bearing numeric cell (the model-upgrade / DS-extension signal). Do NOT fix. |

**Notes:**
- `projectDealForSourcing.ts` (the projection / enforcement surface) was NOT edited — role-gating
  is asserted via the `isFullView` projection output only, never `viewer.role`.
- All non-sensor rows are deterministic + in the default CI gate. No `none`/`proposed`
  rows → no coverage-gap cards enqueued.

## REA-72 — DS conformance: LOICard

Target package: `prototype`. Acceptance file:
`prototype/src/features/sourcing-loi/LOICard.conformance.test.tsx` (DS gate ON).
32 pass / 1 expected-fail (file total); full prototype suite 706 pass / 20 expected-fail
across 43 files. Evidence: `.claude/logs/factory-evidence/REA-72.json`.

jsdom note: jsdom does not resolve CSS custom properties, so DS primitives are asserted on
their stable `data-slot` / `data-variant` / `data-tone` attribute contract, and inline-style
survivors on their `var(--token)` reference (e.g. `el.style.fontSize === 'var(--font-size-base)'`),
never the computed cascade.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — chrome rebuilt on DS Card + status pill on DS Badge (`variant="outline"`); 5 statuses map to the documented tones (signed→success, expired/voided→danger, draft/negotiating→warn) | **existing** | integration-deterministic | group A › "renders a DS Card surface" + "renders a DS Badge … (variant=outline)" + table-driven "status %s maps to DS Badge tone %s" (all 5) |
| AC2 — no hardcoded color/size/weight literals; DS tokens only; DS-only imports; no `viewer.role` branching | **existing** | integration-deterministic + unit (static-source) | group C (h4/colHeader/termLabel/termValue use `var(--font-size-*)`/`var(--font-weight-*)` + "Badge carries no inline hex") + group E "imports from @rede/design-system" + "no hex color literals" + "every fontWeight is a var() ref" + "no raw px fontSize literals" + "never branches on viewer.role in code" (comment-stripped) |
| AC3 — acceptance/conformance test file exists | **existing** | integration-deterministic | `LOICard.conformance.test.tsx` present + green |
| AC4 — section heading ARIA role preserved across the DS Card swap (native `h4`, REA-50 guard) | **existing** | integration-deterministic | group B › "section title resolves as a native level-4 heading" (role + `tagName==='H4'` + text "Letter of Intent") |
| AC5 — behavior preserved: 5 status labels render; signed+signedDate → signed-date note (absent → none); optional rows (Target Close / EMD Status / Contingency Period) conditional; Offer Price + EMD always render | **existing** | integration-deterministic | group D › per-status badge label (×5) + signed-date present/absent + Target Close present/absent + EMD Status present/absent + Contingency Period present/empty + "always renders the Offer Price and EMD rows" |
| AC6 — prototype tests green | **existing** | integration-deterministic | full suite run (706 pass / 20 expected-fail across 43 files) — see evidence file |
| Forward sensor — BadgeTrail steps wrapped in a DS stepper primitive | **existing (expected_failure)** | integration-deterministic | group F › seeded `it.fails` "(AC6-seed) BadgeTrail steps wrapped in DS stepper primitive once DS ships one" — red-on-main (trail is hand-rolled); flips green when the DS grows a `[data-slot="stepper"]` primitive (the model-upgrade / DS-extension signal). Do NOT fix. |

**Notes:**
- `projectDealForLoi.ts` (the projection / enforcement surface) was NOT edited — LOICard
  consumes `LoiProjectedView` and never branches on `viewer.role`; role-gating is asserted
  via projection output upstream, not in this component.
- All non-sensor rows are deterministic + in the default CI gate. No `none`/`proposed`
  rows → no coverage-gap cards enqueued.

## REA-85 — LP persona chip renders in its dedicated persona color

Target package: `design-system` (the lp tone lives in the DS; the prototype stages
consume it). Acceptance file: `design-system/src/__tests__/REA-85.acceptance.test.ts`.
28 pass / 1 expected-fail. AC-8 gates all exit 0: design-system `build:lib`; prototype
`typecheck` / `lint` / `test` (870 pass / 28 expected-fail across 50 files).
Evidence: `.claude/logs/factory-evidence/REA-85.json`.

Rule (from the story): the `lp` viewer's persona chip MUST render in the lp persona
color (today identical to investor), never a gray/`none` default, across every stage.

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC-1 — DS BadgeTone/PersonaChip tone set includes `lp`; `<PersonaChip persona="lp">` renders `data-tone="lp"`, no TS error | **existing** | integration-deterministic | AC-1 block (badge.tsx `lp:` tone key + render `data-tone==='lp'` + `BadgeTone='lp'` typechecks + cva emits a class) |
| AC-2 — `--ds-lp` in `personaDark`+`personaLight` (tokens.ts) AND both ds-tokens.css blocks; value === `--ds-investor` (resolved equality, no literal) | **existing** | integration-deterministic | AC-2 block (tokens.ts strict equality both themes + css pairwise dark/light equality, 2 of each, no hardcoded hex) |
| AC-3 — `PERSONA_IDS.includes('lp')`, `PERSONA_LABEL.lp` defined, `PERSONA_TOKENS` has `{id:'lp',…}` | **existing** | integration-deterministic | AC-3 block |
| AC-4 — `badgeVariants` (badge.tsx) + `alertVariants` (alert.tsx) have an `lp:` tone key referencing `var(--ds-lp)` | **existing** | unit (static-source) | AC-4 block (toMatch `lp:` … `var(--ds-lp)` in both files) |
| AC-5 — `SourcingStage.tsx` + `SourcingLOIStage.tsx`: zero `as never`; both `persona={viewer.role}` (no cast/wrapper) | **existing** | unit (static-source) | AC-5 block (not.toMatch `as never` + toMatch `persona={viewer.role}` ×2) |
| AC-6 — all 6 stage files: zero `resolvePersonaId`/`resolvePersonaTone` defs AND zero `lp↔investor` literal mapping pairs | **existing** | unit (static-source) | AC-6 block (×6 files: not.toMatch resolvePersonaId/Tone + not.toMatch lp↔investor same-line) |
| AC-7 — rendered lp chip has `data-tone="lp"` (not `none`/absent), className references `var(--ds-lp)`, AND `personaDark['--ds-lp']===personaDark['--ds-investor']` | **existing** | integration-deterministic | AC-7 block (render assertions + token equality, not a literal) |
| AC-8 — DS `build:lib` + prototype `typecheck`/`lint`/`test` all exit 0 | **existing** | integration-deterministic | the four gate commands — exit 0 each; see evidence file |
| Forward sensor — lp owns a distinct color (diverges from investor) | **existing (expected_failure)** | integration-deterministic | `it.fails` "personaDark[--ds-lp] !== personaDark[--ds-investor]" — red-on-main (lp mirrors investor today); flips green when lp earns its own palette entry. Do NOT fix. |

**Notes:**
- `resolvePersonaLabel(role)` (a label-only display helper) remains in the stage files and
  is permitted — AC-6 forbids only `resolvePersonaId`/`resolvePersonaTone` (the old tone
  re-derivation) and `lp↔investor` literal tone maps, all of which are absent.
- All non-sensor rows are deterministic + in the default CI gate. No `none`/`proposed`
  rows → no coverage-gap cards enqueued.

## REA-88 — App-level tokens.css gains a complete light-mode set

Acceptance file: `prototype/src/styles/tokens.light.conformance.test.ts`
(37 pass / 1 expected-fail). Full suite: 52 files, 935 pass / 32 expected-fail.
Gate: prototype `test` exit 0 (coverage gate green: lines 85.85 ≥ 83).
Evidence: `.claude/logs/factory-evidence/REA-88.json`.

Rule (from the story): the prototype's app-level `--color-*` tokens MUST have a
complete light-mode override, activated ONLY by `[data-ds-root][data-theme='light']`,
with values sourced from the DS (`ds-tokens.css` light ramp); dark `:root` is untouched
and the theme is never stamped on `<html>` (REA-35 invariant).

| Rule / acceptance criterion | Status | Type | Test that asserts it |
|---|---|---|---|
| AC1 — light block covers 100% of the dark `--color-*` keys (light set ⊇ dark set) | **existing** | integration-deterministic | AC1 block — real `tokens.css` parsed; brace-balanced `:root` vs light block; missing-key diff === `[]` |
| AC1b — selector is EXACTLY `[data-ds-root][data-theme='light']`; no `@media (prefers-color-scheme`; no light hex on a bare `:root` | **existing** | unit (static-source) | AC1b block (exact-selector contains + media-query absence + dark `:root` lacks `#f5f0e6`) |
| AC1c — representative tokens (`bg`/`text`/`surface`/`border`) flip dark→light + are valid hex; canonical flips match | **existing** | integration-deterministic | AC1c block (per-token dark ≠ light, both match `#hex`; `--color-bg` `#1a1a1a`→`#f5f0e6`, `--color-text` `#ebe8df`→`#1e1b16`, `--color-surface` light `#fffdf9`) |
| AC2 — every app light `--color-*` equals its `--ds-*` source in `ds-tokens.css` light ramp (21 mappings); `--color-neutral` mirrors `--ds-text-dim` `#7a7363`; design-system.html documents the block | **existing** | integration-deterministic | AC2 block (21 DS↔app pairwise hex equality, no literals; neutral special-case; HTML contains the light selector) |
| AC3 — dark `:root` unchanged (`--color-bg #1a1a1a`, `--color-text #ebe8df`, `--color-surface #232323` not the light parchment) | **existing** | integration-deterministic | AC3 block + full dark-conformance suite stays green (52 files pass) |
| AC3b — REA-35 invariant: no `html[data-theme` selector, no `document.documentElement` write in `tokens.css` | **existing** | unit (static-source) | AC3b block (not.toContain `html[data-theme` / `document.documentElement`) |
| Forward sensor — design-system.html light block is machine-readable LIVE CSS byte-identical to the app light ramp | **existing (expected_failure)** | unit (static-source) | `it.fails` — today the HTML block is inside an `<!-- … -->` comment, so comment-stripped parse yields `{}` ≠ app ramp → red-on-main; flips green when the doc is automated to emit real CSS. Do NOT fix. |

**Notes:**
- AC2's "documented" leg passes today via the selector string present in the HTML comment;
  the forward sensor is the stricter machine-readable check (separate concern — doc automation,
  not token correctness).
- All non-sensor rows are deterministic + in the default CI gate. No `none`/`proposed` rows
  → no coverage-gap cards enqueued.

---

## REA-90 — Remove the duplicate summary on /loi (single authoritative summary)

Target package: `prototype`. Acceptance file: `src/features/loi/LOIStage.acceptance.test.tsx`;
conformance reconciled in `LOIStage.conformance.test.tsx`; browser journey
`e2e/rea-90-loi-single-summary.spec.ts` (both themes).

| Rule (acceptance criterion) | Status | Type | Test |
|---|---|---|---|
| AC1 — /loi shows a SINGLE summary; LOIStage's bespoke `summary-strip` is gone (markup, styles, dead helpers removed) | **existing** | unit + integration-deterministic | `LOIStage.acceptance.test.tsx` › AC1 (`summary-strip` null in DOM; source no longer declares the markup/style keys; dead helpers `fmtCurrency`/`daysUntil`/`daysToClose`/`contingentsOutstanding`/`emdStatusLabel` gone; `>= 1` DS MetricTile survives) |
| AC2 — the strip and LOITracker's metrics row no longer duplicate fields; strip-only "Days to Close" label absent | **existing** | unit | `LOIStage.acceptance.test.tsx` › AC2 ("Days to Close" → 0 matches; strip absent so it cannot echo the row) |
| AC1/AC2 hold in a real browser, in BOTH themes (P1c dual-theme hardening) | **existing** | guarded-live (e2e) | `e2e/rea-90-loi-single-summary.spec.ts` — per-theme describe (dark + light): `summary-strip` absent · `>= 1 metric-tile` · no "Days to Close" · no JS errors |
| Forward sensor — EMD Status / Target Close columns adopt DS MetricTile (tile count 2 → `>= 4`) | **existing (expected_failure)** | unit | `it.fails` in `LOIStage.acceptance.test.tsx` §G + `LOIStage.conformance.test.tsx` §G. Red-on-main; flips green when those two LOITracker columns migrate onto DS MetricTile. Do NOT fix. |

**Notes:**
- This finishes the Wave-2 c4 divergence (two stacked summary strips on /loi) — topology-B's
  verified output, re-applied onto current main (post-#155 re-theme) rather than rebased.
- The §G forward sensor is intentionally duplicated across the acceptance + conformance suites
  (REA-90 parity) — both track the same LOITracker MetricTile-migration gap.
