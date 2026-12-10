/**
 * REA-81 browser regression — SDAViewer Outputs tab renders health badges after
 * the em-threshold fix. The discriminating tier-crossing regression (EM badge
 * uses em, not irr) is covered by the unit tests in SDAViewer.conformance.test.tsx
 * (AC-REA81 describe block). This spec proves: (1) the Outputs panel loads in a
 * real browser, (2) health-toned DS Badge primitives are present, and (3) no JS
 * errors surface from the fix.
 */
import { test, expect } from '@playwright/test';

const UNDERWRITING = '/deal/bridgewater-flats/underwriting';

test.describe('REA-81 EM health badge regression', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(UNDERWRITING);
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
  });

  test('Outputs tab renders health-toned DS Badge primitives after EM fix', async ({ page }) => {
    // Click Outputs tab if tabs are present (multi-tab persona path).
    const outputsTab = page.locator('[role="tab"]').filter({ hasText: /^outputs$/i });
    if (await outputsTab.count() > 0) {
      await outputsTab.first().scrollIntoViewIfNeeded();
      await outputsTab.first().click({ force: true });
    }
    // At least one health-toned badge must be visible after the Outputs panel
    // loads. The DSCR badge renders unconditionally in OutputsTab regardless of
    // the highlighted path (it is in the secondary dl, not the highlight card).
    // This proves the Outputs content is rendering and the healthTone wiring
    // (including the fixed EM call) is not throwing errors.
    const healthBadge = page.locator(
      '[data-slot="badge"][data-tone="success"], [data-slot="badge"][data-tone="warn"], [data-slot="badge"][data-tone="danger"]',
    ).first();
    await expect(healthBadge).toBeVisible({ timeout: 8_000 });
    const tone = await healthBadge.getAttribute('data-tone');
    expect(['success', 'warn', 'danger']).toContain(tone);
  });

  test('no JS errors on underwriting page with EM badge fix loaded', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(UNDERWRITING);
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });
});
