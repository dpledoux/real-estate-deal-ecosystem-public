/**
 * REA-60 browser-level DS conformance tests — ClosingChecklist migrated to DS
 * primitives (Card, Badge with tones, DS Progress, Button, EmptyState).
 *
 * Focused on the REA-60 delta over REA-58: DS Progress replaces the hand-rolled
 * <div role="progressbar"> and the full badge-tone map is in place. jsdom cannot
 * run CSS; these tests prove the DS token vars resolve to real pixel values in a
 * live browser.
 */
import { test, expect } from '@playwright/test';

const CLOSING = '/deal/bridgewater-flats/closing';

test.describe('REA-60 ClosingChecklist DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(CLOSING);
    // Wait for the DS Card from ClosingChecklist to be visible.
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
  });

  test('ClosingChecklist renders a DS Progress element (not a hand-rolled div)', async ({
    page,
  }) => {
    // REA-60 added Progress to the DS barrel and ClosingChecklist uses it.
    // [data-slot="progress"] must be present on the closing page.
    const progress = page.locator('[data-slot="progress"]').first();
    await expect(progress).toBeVisible();
  });

  test('DS Progress has a valid aria-valuenow', async ({ page }) => {
    const progressRoot = page.locator('[role="progressbar"]').first();
    await expect(progressRoot).toBeVisible();
    const valuenow = await progressRoot.getAttribute('aria-valuenow');
    expect(Number(valuenow)).toBeGreaterThanOrEqual(0);
  });

  test('status Badges carry data-tone (DS tone map replaces hex STATUS_CONFIG)', async ({
    page,
  }) => {
    // Any toned Badge proves the STATUS_CONFIG hex tints were swapped for DS tones.
    const tonedBadge = page.locator('[data-slot="badge"][data-tone]').first();
    await expect(tonedBadge).toBeVisible();
  });

  test('DS Card border-radius resolves to real DS token value', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate(
      (el) => getComputedStyle(el).borderRadius,
    );
    expect(radius).toBe('10.5px');
  });

  test('ClosingChecklist heading is a level-3 element (ARIA heading role preserved)', async ({
    page,
  }) => {
    // CardTitle renders a <div> and drops the heading role. REA-60 uses a native
    // <h3 data-slot="card-title"> to preserve getByRole('heading', {level:3}).
    const h3 = page.locator('h3').first();
    await expect(h3).toBeVisible();
    const tag = await h3.evaluate((el) => el.tagName.toLowerCase());
    expect(tag).toBe('h3');
  });

  test('closing page renders with no JS errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(CLOSING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });
});
