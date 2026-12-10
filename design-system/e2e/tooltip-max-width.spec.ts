import { expect, test, type Page } from '@playwright/test';

import { DS_ROUTE_SURFACES } from '../src/routes';

const DS_ROOT = '[data-ds-root]';
const LONG_TRIGGER = '[data-testid="long-tooltip-trigger"]';
const LONG_CONTENT = '[data-testid="long-tooltip-content"]';

/**
 * REA-22 — TooltipContent is bounded to `max-w-xs`, so long text WRAPS inside
 * the bound instead of overflowing horizontally and crowding neighbors, while
 * short text stays content-sized (w-fit).
 *
 * The `max-w-xs` utility resolves to Tailwind v4's `--container-xs`. The
 * resolved value is read at runtime (`getComputedStyle(el).maxWidth`) and the
 * geometry asserted against it, so the test is robust whether the container
 * token is the stock 20rem/320px or a repo override. Geometry is checked from
 * the outside, mirroring the computed-style approach in theme-bridge.spec.ts.
 */

/** Read a computed-style property from a live element in the page context. */
function readComputed(
  page: Page,
  selector: string,
  prop: string,
): Promise<string> {
  return page.evaluate(
    ({ sel, name }) => {
      const el = document.querySelector(sel);
      if (el === null) throw new Error(`no element for selector: ${sel}`);
      return getComputedStyle(el).getPropertyValue(name).trim();
    },
    { sel: selector, name: prop },
  );
}

/** Read getBoundingClientRect() for a live element in the page context. */
function readRect(
  page: Page,
  selector: string,
): Promise<{ width: number; height: number }> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el === null) throw new Error(`no element for selector: ${sel}`);
    const r = el.getBoundingClientRect();
    return { width: r.width, height: r.height };
  }, selector);
}

test.describe('REA-22 — tooltip wraps within max-w-xs', () => {
  test('AC2 — long tooltip wraps inside the max-width bound (does not overflow)', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_SURFACES);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    await page.hover(LONG_TRIGGER);
    await page.waitForSelector(LONG_CONTENT, { state: 'visible' });

    // Read the resolved cap at runtime; assert geometry against the live value.
    const maxWidthStr = await readComputed(page, LONG_CONTENT, 'max-width');
    const maxWidthPx = parseFloat(maxWidthStr);
    expect(Number.isNaN(maxWidthPx)).toBe(false);
    // The bound must be a real pixel cap, not `none`.
    expect(maxWidthStr).not.toBe('none');

    // AC2 (story note): the OBSERVED runtime value is 320px (20rem), not the
    // legacy 256px. Pin it so a regression that shrinks `max-w-xs` is caught
    // explicitly instead of silently passing the relative width<=cap check.
    expect(maxWidthPx).toBeGreaterThan(300);
    expect(maxWidthPx).toBeLessThan(340);

    const { width, height } = await readRect(page, LONG_CONTENT);

    // The rendered tooltip never exceeds the resolved cap (allow 1px for
    // sub-pixel rounding). Proves the long address is contained, not overflowing.
    expect(width).toBeLessThanOrEqual(maxWidthPx + 1);

    // It actually WRAPPED, not just clipped: a single line at text-xs (12px,
    // ~16px line-height) plus py-1.5 (6px top+bottom = 12px) tops out near 28px.
    // Multi-line content is comfortably taller than one line.
    const singleLineHeight = 28;
    expect(height).toBeGreaterThan(singleLineHeight);
  });

  test('AC3 — short tooltip stays content-sized, well under the max-width cap', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_SURFACES);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // The existing short gallery tooltip ("Tooltip on shadow-1 elevation.").
    const shortTrigger = page.getByRole('button', { name: 'Hover for tooltip' });
    await shortTrigger.hover();
    const shortContent = page.getByText('Tooltip on shadow-1 elevation.');
    await shortContent.waitFor({ state: 'visible' });

    const box = await shortContent.boundingBox();
    if (box === null) throw new Error('short tooltip has no bounding box');

    // Resolve the cap from the live max-width on the same content node.
    const maxWidthStr = await page.evaluate(() => {
      const el = document.querySelector('[data-slot="tooltip-content"]');
      if (el === null) throw new Error('no tooltip-content on page');
      return getComputedStyle(el).maxWidth;
    });
    const maxWidthPx = parseFloat(maxWidthStr);

    // Content-sized: substantially narrower than the cap (w-fit, not forced to
    // the full max-width). Use a generous margin so the assertion is robust.
    expect(box.width).toBeLessThan(maxWidthPx * 0.85);
  });
});
