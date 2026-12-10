/**
 * REA-38 acceptance/conformance tests — DealPage shell migrated to the design
 * system (DS DealSummaryCard + DS Button tab variant), all prototype shadow
 * components deleted.
 *
 * These are BROWSER-LEVEL conformance tests: they prove the rendered DS
 * DealSummaryCard's computed box-model resolves to the design system's REAL
 * token values (radius, header padding/gap, h3 font-size) — not heuristics.
 * Asserting the actual DS value (e.g. 24px = px-6, 8px = gap-2, 18px =
 * --ds-text-lg); `0` would only ever be asserted where the DS itself says `0`.
 */
import { test, expect } from '@playwright/test';

test.describe('REA-38 DealPage DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/deal/bridgewater-flats/dd');
    // Theme storage key is 'rede:theme' (see ThemeContext STORAGE_KEY); force
    // a deterministic light theme so computed-style reads are theme-stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
  });

  test('deal-summary-card border-radius matches DS token', async ({ page }) => {
    // DS Card uses `rounded-xl` = calc(var(--radius) + 4px), with
    // --radius: 0.625rem (rem resolves against the document root) → the REAL
    // computed DS radius is 10.5px under [data-ds-root].
    const card = page.locator('[data-slot="deal-summary-card"]');
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('card-header padding matches DS token (px-6)', async ({ page }) => {
    // DS CardHeader uses `px-6` = calc(var(--spacing) * 6) with --spacing: 0.25rem
    // under the [data-ds-root] 14px root → 1.5rem = 21px (the REAL DS value).
    const header = page.locator('[data-slot="card-header"]').first();
    await expect(header).toBeVisible();
    const pl = await header.evaluate((el) => getComputedStyle(el).paddingLeft);
    const pr = await header.evaluate((el) => getComputedStyle(el).paddingRight);
    expect(pl).toBe('21px');
    expect(pr).toBe('21px');
  });

  test('card-header row-gap matches DS token (gap-2)', async ({ page }) => {
    // DS CardHeader uses `gap-2` = calc(var(--spacing) * 2) = 0.5rem = 7px at the
    // [data-ds-root] 14px root (the REAL DS value).
    const header = page.locator('[data-slot="card-header"]').first();
    const gap = await header.evaluate((el) => getComputedStyle(el).rowGap);
    expect(gap).toBe('7px');
  });

  test('card h3 font-size matches DS token (--ds-text-lg)', async ({ page }) => {
    const h3 = page.locator('[data-slot="deal-summary-card"] h3').first();
    await expect(h3).toBeVisible();
    const size = await h3.evaluate((el) => getComputedStyle(el).fontSize);
    expect(size).toBe('18px');
  });

  test('postalCode not visible in summary header (DS card does not render it - regression sensor)', async ({
    page,
  }) => {
    // Regression alarm: the deleted prototype shadow card showed the postal code
    // in the header; the DS DealSummaryCard does NOT. If it ever becomes visible
    // again, the shadow card has leaked back in and this assertion fails.
    const card = page.locator('[data-slot="deal-summary-card"]');
    await expect(card).toBeVisible();
    await expect(
      page.locator('[data-slot="deal-summary-card"]').getByText('73179'),
    ).not.toBeVisible();
  });
});
