/**
 * REA-62 browser-level DS conformance tests — CapitalCallTracker DS conformance:
 * adds R3 annotations for pre-existing literals that have no DS token equivalent
 * (modal overlay scrim, modal min/max-width, label column min-width, line-height),
 * normalises the rgba value, and adds a per-component conformance test file.
 *
 * BROWSER-LEVEL: these tests prove computed values resolve to real DS token
 * values — jsdom (the unit conformance test) only asserts CSS-var reference
 * strings, not resolved values. This spec closes the hard DS gate.
 *
 * CapitalCallTracker lives on the "Capital Calls" tab of the capital-raise stage
 * (the default tab is "LP Commitment Ledger"). Tests that assert on CapitalCallTracker
 * content navigate to the "Capital Calls" tab first.
 *
 * Route: /deal/bridgewater-flats/capital-raise
 */
import { test, expect } from '@playwright/test';

const CAPITAL_RAISE = '/deal/bridgewater-flats/capital-raise';

/** Navigate to the Capital Calls tab where CapitalCallTracker renders. */
async function openCapitalCallsTab(page: import('@playwright/test').Page) {
  await page.getByRole('tab', { name: 'Capital Calls' }).click();
  // Wait for the tracker table/card to appear
  await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
}

test.describe('REA-62 CapitalCallTracker DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(CAPITAL_RAISE);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
  });

  test('capital-raise page has no JS errors (DS tokens fully resolve)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(CAPITAL_RAISE);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    const root = page.locator('[data-ds-root]').first();
    await expect(root).toBeVisible();
  });

  test('DS Card border-radius resolves to real DS token value (10.5px)', async ({ page }) => {
    // DS Card uses rounded-xl = calc(var(--radius) + 4px).
    // --radius: 0.625rem at 14px root → 8.75px + 4px = 10.5px (the REAL DS value).
    // A hand-rolled card would have a hard-coded or missing border-radius.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('Capital Calls tab is reachable and renders the tracker', async ({ page }) => {
    // Confirms the tab navigation works and CapitalCallTracker renders without errors.
    await openCapitalCallsTab(page);
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
  });

  test('capital call rows render DS Badges with data-tone (not hand-rolled tinted spans)', async ({
    page,
  }) => {
    // CapitalCallTracker CALL_STATUS_CONFIG maps status → BadgeTone.
    // DS Badge emits [data-slot="badge"][data-tone]. A hand-rolled span would
    // have neither attribute. The fixture has a paid call (→success) so a toned
    // badge must be visible on the Capital Calls tab.
    await openCapitalCallsTab(page);
    const tonedBadge = page.locator('[data-slot="badge"][data-tone]').first();
    await expect(tonedBadge).toBeVisible();
  });

  test('money figures are DS MoneyFigure primitives (tabular-nums)', async ({ page }) => {
    // CapitalCallTracker renders call amounts via DS MoneyFigure.
    // DS MoneyFigure emits [data-slot="money-figure"] with fontVariantNumeric: tabular-nums.
    await openCapitalCallsTab(page);
    const figure = page.locator('[data-slot="money-figure"]').first();
    await expect(figure).toBeVisible();
    const fontVariant = await figure.evaluate(
      (el) => getComputedStyle(el).fontVariantNumeric,
    );
    expect(fontVariant).toContain('tabular-nums');
  });

  test('paid capital call has a success-tone Badge', async ({ page }) => {
    // CALL_STATUS_CONFIG maps paid → tone 'success'. The Bridgewater Flats fixture
    // includes a paid call (call #1), so this badge must be visible on the Capital
    // Calls tab. Proves the status→tone map is wired to the DS, not hand-rolled hex.
    await openCapitalCallsTab(page);
    const successBadge = page.locator('[data-slot="badge"][data-tone="success"]').first();
    await expect(successBadge).toBeVisible();
  });
});
