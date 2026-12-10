import { expect, test, type Page } from '@playwright/test';

const DS_ROOT = '[data-ds-root]';
const OVERVIEW_CARD = '[data-testid="overview-card"]';

/**
 * Read a single computed box-model property (in px) from the first element
 * matching `selector`, evaluated in the live page context. Returns the numeric
 * pixel value via parseFloat so callers can assert against the DS token in px.
 */
function readPx(page: Page, selector: string, prop: string): Promise<number> {
  return page.evaluate(
    ({ sel, name }) => {
      const el = document.querySelector(sel);
      if (el === null) throw new Error(`no element for selector: ${sel}`);
      const raw = getComputedStyle(el).getPropertyValue(name);
      return parseFloat(raw);
    },
    { sel: selector, name: prop },
  );
}

test.describe('card box model — DS spacing tokens', () => {
  test('B1 — CardContent paddingLeft resolves to --ds-space-6 (24px)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Tailwind `px-6` → calc(var(--spacing) * 6) = 24px = --ds-space-6.
    // If --spacing failed to emit (the REA-5 bug), this collapses to 0.
    const paddingLeft = await readPx(
      page,
      `${OVERVIEW_CARD} [data-slot="card-content"]`,
      'padding-left',
    );
    expect(paddingLeft).toBeCloseTo(24, 0);
  });

  test('B2 — CardHeader rowGap resolves to --ds-space-2 (8px)', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Tailwind `gap-2` → calc(var(--spacing) * 2) = 8px = --ds-space-2.
    // Assert row-gap (not the `gap` shorthand, which computes as "8px 8px").
    const rowGap = await readPx(
      page,
      `${OVERVIEW_CARD} [data-slot="card-header"]`,
      'row-gap',
    );
    expect(rowGap).toBeCloseTo(8, 0);
  });
});
