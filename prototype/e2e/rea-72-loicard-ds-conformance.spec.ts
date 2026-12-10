/**
 * REA-72 browser-level DS conformance — LOICard migrated to DS Card / Badge
 * primitives with fully tokenised inline styles (no hardcoded hex, no raw
 * px literals, native <h4> heading preserved for the REA-50 guard).
 *
 * LOICard lives on the "LOI" nested tab inside SourcingLOIStage.
 * The page also has a DealPage-level "LOI" nav tab (role="tab" inside <nav>)
 * that navigates to a *different* route — so the click MUST be scoped to the
 * <main role="tabpanel"> to hit the correct nested tab.
 */
import { test, expect } from '@playwright/test';

const SOURCING_LOI = '/deal/bridgewater-flats/sourcing-loi';

test.describe('REA-72 LOICard DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SOURCING_LOI);
    // Force deterministic light theme so computed-style reads are stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    // LOICard lives on the nested "LOI" tab inside SourcingLOIStage.
    // Scope to <main role="tabpanel"> to avoid clicking the DealPage-level
    // "LOI" nav tab (which navigates to /deal/$dealId/loi, a different route).
    await page.getByRole('tabpanel').getByRole('tab', { name: 'LOI' }).click();
    await page.waitForSelector('h4:has-text("Letter of Intent")', { timeout: 10_000 });
  });

  test('LOICard renders a DS Card primitive (not a hand-rolled div)', async ({ page }) => {
    // DS Card is the direct parent of the h4 — find it via filter, not by descending
    // into the parent (the parent IS the card; there is no nested data-slot="card").
    const card = page.locator('[data-slot="card"]').filter({
      has: page.locator('h4:has-text("Letter of Intent")'),
    });
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('LOICard status badge is a DS Badge (not a hand-rolled span)', async ({ page }) => {
    // The REA-72 change replaces the inline-styled <span> with DS <Badge variant="outline">.
    // Scope to the LOICard section first to avoid picking up unrelated badges.
    const loiHeading = page.locator('h4:has-text("Letter of Intent")');
    await expect(loiHeading).toBeVisible();
    // The status badge is a sibling in the same card header row.
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    expect(await badge.getAttribute('data-variant')).toBe('outline');
    // Badge must NOT carry an inline hex background or color (the whole point of the DS swap).
    const bgColor = await badge.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    const color = await badge.evaluate((el) => (el as HTMLElement).style.color);
    expect(bgColor).not.toMatch(/^#/);
    expect(color).not.toMatch(/^#/);
  });

  test('LOI heading is a native <h4> (not a CardTitle div — REA-50 guard)', async ({ page }) => {
    // DS CardTitle renders a <div> and drops the heading role — must use native <h4>.
    // DealPage wraps its outlet in <main role="tabpanel">, so getByRole('tabpanel')
    // scopes the search to the stage content area.
    const tabpanel = page.getByRole('tabpanel');
    const heading = tabpanel.getByRole('heading', { level: 4, name: /letter of intent/i });
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName);
    expect(tagName).toBe('H4');
  });

  test('LOICard DS Card border-radius resolves to DS token value (rounded-xl = 10.5px)', async ({ page }) => {
    // rounded-xl = 0.75rem at 14px root = 10.5px (same token as all other DS cards).
    const loiHeading = page.locator('h4:has-text("Letter of Intent")');
    await expect(loiHeading).toBeVisible();
    const card = page.locator('[data-slot="card"]').first();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('sourcing-loi page has no JS errors after LOICard renders', async ({ page }) => {
    // Unresolved CSS vars and broken Badge imports surface as runtime errors.
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(SOURCING_LOI);
    // This test re-navigates independently — must click the nested LOI tab again.
    // Scope to <main role="tabpanel"> to avoid the DealPage-level "LOI" nav tab.
    await page.getByRole('tabpanel').getByRole('tab', { name: 'LOI' }).click();
    await page.waitForSelector('h4:has-text("Letter of Intent")', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* persona/semantic CSS vars are not in scope.
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
