import { expect, test, type Page } from '@playwright/test';

import { DS_ROUTE_PATTERNS } from '../src/routes';

const DS_ROOT = '[data-ds-root]';
const MEDIA_GRID = '[data-slot="media-grid"]';
const MEDIA_GRID_ITEM = '[data-slot="media-grid-item"]';
const MEDIA_GRID_SKELETON = '[data-slot="media-grid-skeleton"]';

/**
 * Read a single computed box-model property (in px) from the first element
 * matching `selector`, evaluated in the live page context.
 */
function readPx(page: Page, selector: string, prop: string): Promise<number> {
  return page.evaluate(
    ({ sel, name }) => {
      const el = document.querySelector(sel);
      if (el === null) throw new Error(`no element for selector: ${sel}`);
      return parseFloat(getComputedStyle(el).getPropertyValue(name));
    },
    { sel: selector, name: prop },
  );
}

test.describe('media-grid e2e — computed token values + graceful states (REA-93)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(DS_ROUTE_PATTERNS);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);
  });

  /* M1 — grid container is rendered in the gallery */
  test('M1 — grid container present with role="region" and aria-label', async ({
    page,
  }) => {
    const grid = page.locator(MEDIA_GRID).first();
    await expect(grid).toBeVisible();
    await expect(grid).toHaveAttribute('role', 'region');
    const label = await grid.getAttribute('aria-label');
    expect(label?.length).toBeGreaterThan(0);
  });

  /* M2 — photo items render with data-slot="media-grid-item" */
  test('M2 — photo items present (data-slot="media-grid-item")', async ({
    page,
  }) => {
    const items = page.locator(MEDIA_GRID_ITEM);
    expect(await items.count()).toBeGreaterThan(0);
  });

  /* M3 — grid gap resolves to the REAL --ds-space-3 token value (12px) */
  test('M3 — grid column-gap resolves to --ds-space-3 (12px)', async ({
    page,
  }) => {
    const columnGap = await readPx(page, MEDIA_GRID, 'column-gap');
    // --ds-space-3 = 12px  (invariantTokens catalog value)
    expect(columnGap).toBeCloseTo(12, 0);
  });

  /* M4 — item border-radius resolves to the REAL --ds-radius token value (10px) */
  test('M4 — item border-radius resolves to --ds-radius (10px)', async ({
    page,
  }) => {
    const radius = await readPx(page, MEDIA_GRID_ITEM, 'border-radius');
    // --ds-radius = 10px  (invariantTokens catalog value)
    expect(radius).toBeCloseTo(10, 0);
  });

  /* M5 — loading state renders skeletons */
  test('M5 — loading state renders data-slot="media-grid-skeleton" cells', async ({
    page,
  }) => {
    const skeletons = page.locator(MEDIA_GRID_SKELETON);
    expect(await skeletons.count()).toBeGreaterThan(0);
  });

  /* M6 — empty state renders EmptyState, not a broken grid */
  test('M6 — empty-photos grid renders EmptyState (data-empty present)', async ({
    page,
  }) => {
    const emptyGrid = page.locator(`${MEDIA_GRID}[data-empty]`);
    await expect(emptyGrid).toBeVisible();
    await expect(emptyGrid.locator('[data-slot="empty-state"]')).toBeVisible();
    // No photo items inside the empty grid
    expect(await emptyGrid.locator(MEDIA_GRID_ITEM).count()).toBe(0);
  });

  /* M7 — in both themes the grid container stays visible */
  test('M7 — MediaGrid present in dark theme', async ({ page }) => {
    await page.getByRole('button', { name: /switch to dark theme/i }).click();
    await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);
    await expect(page.locator(MEDIA_GRID).first()).toBeVisible();
  });
});
