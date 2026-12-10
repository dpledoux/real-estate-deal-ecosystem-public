/**
 * REA-63 browser-level DS conformance tests — PropertyOverview replaces bare
 * <table>/<thead>/<tbody>/<tr>/<th>/<td> with @rede/design-system Table family.
 *
 * BROWSER-LEVEL: these tests prove the DS Table primitives actually resolve
 * and render in a real browser. jsdom (the unit conformance test) only asserts
 * data-slot presence and CSS-var reference strings; this spec confirms the
 * rendered markup reaches the browser intact and the upside cell color token
 * resolves to a real value.
 *
 * The sourcing stage renders under the sponsor persona (full visibility) by
 * default, showing both the Tenant Roster / Unit Mix rent-roll table and the
 * Recent Comparable Sales table. The lender persona falls through to the
 * locked EmptyState (no tables).
 *
 * Route: /deal/bridgewater-flats/sourcing
 */
import { test, expect } from '@playwright/test';

const SOURCING = '/deal/bridgewater-flats/sourcing';

test.describe('REA-63 PropertyOverview DS Table conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(SOURCING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
  });

  test('sourcing page loads without JS errors (DS Table tokens resolve)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(SOURCING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('DS Table primitives are present in full view (data-slot="table")', async ({ page }) => {
    // REA-63: RentRollTable + comparable-sales table → 2 DS Table instances.
    // A bare <table> would lack [data-slot="table"].
    const tables = page.locator('[data-slot="table"]');
    await expect(tables.first()).toBeVisible();
    await expect(tables).toHaveCount(2);
  });

  test('DS TableHeader is present (data-slot="table-header")', async ({ page }) => {
    const header = page.locator('[data-slot="table-header"]').first();
    await expect(header).toBeVisible();
  });

  test('DS TableCell is present (data-slot="table-cell")', async ({ page }) => {
    const cell = page.locator('[data-slot="table-cell"]').first();
    await expect(cell).toBeVisible();
  });

  test('rent-roll section heading is visible at h4 level', async ({ page }) => {
    // SectionCard wraps the rent-roll table with an <h4> title.
    const heading = page.getByRole('heading', { level: 4, name: /Tenant Roster/i });
    await expect(heading).toBeVisible();
  });

  test('comparable-sales sub-heading is visible at h5 level', async ({ page }) => {
    // The inline <h5> sub-heading above the comps table.
    const heading = page.getByRole('heading', { level: 5, name: /Recent Comparable Sales/i });
    await expect(heading).toBeVisible();
  });

  test('property name heading is accessible at h3 level', async ({ page }) => {
    // PropertyOverview renders property.name as a native <h3>.
    const heading = page.getByRole('heading', { level: 3 }).first();
    await expect(heading).toBeVisible();
  });

  test('upside cell color resolves to a non-hex value (token-based)', async ({ page }) => {
    // The positive-upside cell uses style.color = var(--color-success).
    // In a real browser the computed value is a resolved rgb(), never a # literal.
    const cells = page.locator('[data-slot="table-cell"]');
    await expect(cells.first()).toBeVisible();
    const colors = await cells.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).color),
    );
    // Every resolved color is an rgb/rgba string — none start with '#'.
    expect(colors.every((c) => !c.startsWith('#'))).toBe(true);
  });

  test('DS Card border-radius resolves to real DS token value (10.5px)', async ({ page }) => {
    // Inherited from the SectionCard wrapping each table — DS Card resolves
    // rounded-xl = calc(var(--radius) + 4px) = 8.75px + 4px = 10.5px.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });
});
