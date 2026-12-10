/**
 * REA-53 browser-level DS conformance — SDAViewer migrated to DS Badge tones
 * for health indicators (IRR/DSCR), tokenized literals, and formatRatio.
 *
 * SDAViewer is visible on the underwriting route when the deal has SDA data.
 * The Outputs tab surfaces the IRR/DSCR health badges; the default tab varies
 * by persona but Sponsor sees all three tabs.
 */
import { test, expect } from '@playwright/test';

const UNDERWRITING = '/deal/bridgewater-flats/underwriting';

test.describe('REA-53 SDAViewer DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(UNDERWRITING);
    // Force deterministic light theme so computed-style reads are stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
  });

  test('SDAViewer renders DS Card (not a hand-rolled div)', async ({ page }) => {
    // A real DS <Card> carries data-slot="card" + bg-card + rounded-xl.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
    expect(classes).toContain('rounded-xl');
  });

  test('SDAViewer renders DS Button primitives (version trigger + tabs)', async ({ page }) => {
    // The version badge and tab controls must be real DS <Button> primitives
    // carrying data-slot="button", not raw <button style={...}> elements.
    const button = page.locator('[data-slot="button"]').first();
    await expect(button).toBeVisible();
  });

  test('DS Badge with health tone is rendered on the Outputs tab', async ({ page }) => {
    // The REA-53 change replaces inline irrHealthColor/dscrHealthColor with DS
    // Badge tones. The Outputs tab is the second tab for Sponsor; scroll into
    // view and use force:true to bypass any card-overlay pointer interception.
    // Note: the persona chip badge (data-tone="sponsor") is always first in DOM,
    // so we must query specifically for health tones (success/warn/danger).
    const outputsTab = page.locator('[role="tab"]').filter({ hasText: /^outputs$/i });
    if (await outputsTab.count() > 0) {
      await outputsTab.first().scrollIntoViewIfNeeded();
      await outputsTab.first().click({ force: true });
    }
    // Wait for a health-toned badge — success, warn, or danger (not persona chip).
    const healthBadge = page.locator(
      '[data-slot="badge"][data-tone="success"], [data-slot="badge"][data-tone="warn"], [data-slot="badge"][data-tone="danger"]'
    ).first();
    await expect(healthBadge).toBeVisible({ timeout: 5_000 });
    const tone = await healthBadge.getAttribute('data-tone');
    expect(['success', 'warn', 'danger']).toContain(tone);
  });

  test('health badges carry explicit tone values (not un-toned fallback)', async ({ page }) => {
    // Tones must resolve from the healthTone() thresholds. An un-toned badge
    // would render with data-tone absent or "neutral" only — asserting a real
    // health tone (success/warn/danger) proves the threshold mapping is wired.
    // Toned badges are present even before tab navigation: the persona chip
    // (from UnderwritingStage) always carries a data-tone. The health badges
    // appear after clicking Outputs; we check both.
    const badges = page.locator('[data-slot="badge"][data-tone]');
    // Persona chip badge is always present without tab navigation.
    await expect(badges.first()).toBeVisible();
    const count = await badges.count();
    expect(count).toBeGreaterThan(0);
    // Now navigate to Outputs to surface IRR/DSCR health badges.
    const outputsTab = page.locator('[role="tab"]').filter({ hasText: /^outputs$/i });
    if (await outputsTab.count() > 0) {
      await outputsTab.first().scrollIntoViewIfNeeded();
      await outputsTab.first().click({ force: true });
      // After clicking Outputs, at least one health-mapped tone must appear.
      const healthBadges = page.locator('[data-slot="badge"][data-tone="success"], [data-slot="badge"][data-tone="warn"], [data-slot="badge"][data-tone="danger"]');
      await expect(healthBadges.first()).toBeVisible({ timeout: 5_000 });
    }
  });

  test('underwriting page has no JS errors after SDAViewer load', async ({ page }) => {
    // Proves DS token resolution is healthy — unresolved CSS vars and broken
    // Badge imports surface as runtime errors.
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(UNDERWRITING);
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS Badge tone vars resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* persona/semantic CSS vars are not in scope
    // and Badge tones silently fall back to transparent.
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });

  test('DS Card border-radius resolves to DS token value (rounded-xl = 10.5px)', async ({ page }) => {
    // Same token math as REA-48: rounded-xl = 0.75rem at 14px root = 10.5px.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });
});
