/**
 * REA-94 browser-level DS conformance — PropertyOverview photo grid swapped
 * from placeholder <div>s to the @rede/design-system MediaGrid primitive.
 *
 * Verifies:
 *  - The photo region carries data-slot="media-grid" (DS primitive in use)
 *  - The grid is labelled "Property photos" (accessible region)
 *  - No JS page errors (MediaGrid import resolves cleanly)
 *  - Summary-view personas (lender) see no photo grid
 *
 * Route: /deal/bridgewater-flats/sourcing
 */
import { test, expect } from '@playwright/test';

const SOURCING = '/deal/bridgewater-flats/sourcing';

test.describe('REA-94 PropertyOverview — DS MediaGrid photo grid', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(SOURCING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
  });

  test('photo region uses DS MediaGrid primitive (data-slot="media-grid")', async ({ page }) => {
    // Full view (sponsor default) — MediaGrid must render with its data-slot.
    const grid = page.locator('[data-slot="media-grid"]');
    await expect(grid).toBeVisible();
    await expect(grid).toHaveAttribute('aria-label', 'Property photos');
  });

  test('MediaGrid items are present (data-slot="media-grid-item")', async ({ page }) => {
    // Bridgewater fixture has 5 photos — at least one item must render.
    const items = page.locator('[data-slot="media-grid-item"]');
    await expect(items.first()).toBeVisible();
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('no JS errors on sourcing page with MediaGrid (DS import resolves)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(SOURCING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('summary-view persona (lender) sees no photo grid', async ({ page }) => {
    // PersonaSwitcher renders named buttons in DealPage — click "Lender" to switch.
    await page.locator('button').filter({ hasText: /^Lender$/ }).click();
    // Summary view: no photo grid (PropertyOverview shows locked EmptyState instead).
    await expect(page.locator('[data-slot="media-grid"]')).toHaveCount(0);
  });
});
