import { test, expect } from '../_fixtures/console-guard'

/**
 * Critical-journey behavioral spine (Regression-Spine Pillar 2).
 *
 * SURFACE-LEVEL BY DESIGN. This is a prototype that will deepen into a product;
 * these lock in the behavior that is TRUE TODAY for the journeys that carry value,
 * and they deepen as the journeys gain depth (dedicated discovery pending). They
 * are the "behavioral" half of the spine — Mode B ("opens, but does the wrong
 * thing") — complementing the route-smoke floor (Mode A).
 *
 * GP = `sponsor` role; LP = `lp` role (prototype/src/schemas/Role.ts).
 * Journey 4 ("GP stages a new deal for underwriting") is intentionally omitted —
 * the create/stage-deal flow is not built yet (needs dedicated discovery).
 */

const DEAL = 'bridgewater-flats'
const UNDERWRITING = `/deal/${DEAL}/underwriting`

// ── J1 — a GP sees all in-flight deals at a glance ──────────────────────────
test('J1 (GP): the portfolio shows every in-flight deal, with a stage-scanning view', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' })

  // GP sees ALL in-flight deals — 6 fixtures behind GET /api/deals.
  await expect(page.getByText(/6 deals in the pipeline/i)).toBeVisible()

  // The compact table where stage + financials are scanned per deal.
  await expect(page.getByRole('table')).toBeVisible()
})

// ── J3 — a GP underwriter sees a deal's snapshot ────────────────────────────
test('J3 (GP underwriter): the deal snapshot shows a balanced capital structure', async ({
  page,
}) => {
  await page.goto(UNDERWRITING, { waitUntil: 'networkidle' })

  // The sponsor capital-structure snapshot is present...
  await expect(
    page.getByRole('heading', { name: 'Capital Structure', exact: true }),
  ).toBeVisible()

  // ...and Sources balance Uses (the underwriting sanity check — no delta).
  await expect(page.getByText(/balanced/i).first()).toBeVisible()
})

// ── J2 — an LP sees a correctly role-gated view (not the sponsor's model) ────
test('J2 (LP): the sponsor-only capital structure is gated when viewing as an LP', async ({
  page,
}) => {
  await page.goto(UNDERWRITING, { waitUntil: 'networkidle' })

  // GP (default) sees the full sponsor capital structure.
  await expect(
    page.getByRole('heading', { name: 'Capital Structure', exact: true }),
  ).toBeVisible()

  // Switch the "view as" persona to LP; the sponsor-only model is now withheld.
  await page.getByRole('button', { name: 'LP Investor' }).click()
  await expect(
    page.getByRole('heading', { name: 'Capital Structure', exact: true }),
  ).toHaveCount(0)
})
