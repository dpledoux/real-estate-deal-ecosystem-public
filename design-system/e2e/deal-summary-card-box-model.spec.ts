import { expect, test, type Page } from '@playwright/test';

import { DS_ROUTE_PATTERNS } from '../src/routes';

const DS_ROOT = '[data-ds-root]';
const DEAL_SUMMARY_CARD = '[data-slot="deal-summary-card"]';
const METRIC_TILE = '[data-slot="metric-tile"]';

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

test.describe('deal-summary-card box model — DS spacing tokens', () => {
  test('P1 — DealSummaryCard rowGap resolves to --ds-space-4 (16px)', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_PATTERNS);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Tailwind `gap-4` → calc(var(--spacing) * 4) = 16px = --ds-space-4.
    // Assert row-gap (not the `gap` shorthand, which computes as "16px 16px").
    const rowGap = await readPx(page, DEAL_SUMMARY_CARD, 'row-gap');
    expect(rowGap).toBeCloseTo(16, 0);
  });

  test('P2 — MetricTile rowGap resolves to --ds-space-1 (4px)', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_PATTERNS);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Tailwind `gap-1` → calc(var(--spacing) * 1) = 4px = --ds-space-1.
    // Assert row-gap (not the `gap` shorthand, which computes as "4px 4px").
    const rowGap = await readPx(page, METRIC_TILE, 'row-gap');
    expect(rowGap).toBeCloseTo(4, 0);
  });

  test('P3 — status pill stays inside the card; long titles truncate (no overflow)', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_PATTERNS);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Regression: a long deal name must TRUNCATE inside the header, not blow the
    // grid track wide and shove the StatusPill outside the card (the clipping
    // bug). Assert every pill is contained, and the long-name edge card truncates.
    const cards = await page.$$eval(DEAL_SUMMARY_CARD, (els) =>
      els.map((card) => {
        const cr = card.getBoundingClientRect();
        const pill = card.querySelector('[data-slot="status-pill"]');
        const title = card.querySelector('h3');
        const pr = pill!.getBoundingClientRect();
        return {
          pillContained: pr.right <= cr.right + 1,
          titleTruncated: title!.scrollWidth > title!.clientWidth + 1,
        };
      }),
    );

    expect(cards.length).toBeGreaterThan(0);
    // Every status pill is fully within its card (no horizontal overflow).
    expect(cards.every((c) => c.pillContained)).toBe(true);
    // At least one card (the long-name edge case) truncates instead of overflowing.
    expect(cards.some((c) => c.titleTruncated)).toBe(true);
  });
});
