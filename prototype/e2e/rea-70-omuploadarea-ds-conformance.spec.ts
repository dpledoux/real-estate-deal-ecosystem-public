/**
 * REA-70 browser-level DS conformance — OMUploadArea migrated to DS
 * Card + Button (outline/sm) primitives with fully tokenised inline styles
 * (no hardcoded hex, no raw px literals except display-glyph exception).
 *
 * OMUploadArea lives on the Sourcing + LOI stage tab (sponsor/broker only —
 * default persona is sponsor so canAccessOm = true without explicit override).
 */
import { test, expect } from '@playwright/test';

const SOURCING_LOI = '/deal/bridgewater-flats/sourcing-loi';

test.describe('REA-70 OMUploadArea DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SOURCING_LOI);
    // Force deterministic light theme so computed-style reads are stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
  });

  test('file-received card is a DS Card primitive (not a hand-rolled div)', async ({ page }) => {
    // A real DS <Card> carries data-slot="card" + bg-card class.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('download button is a DS Button (outline / sm)', async ({ page }) => {
    // The REA-70 change replaces the hand-rolled <button> with DS <Button variant="outline" size="sm">.
    // A DS Button carries data-slot="button". Scope by aria-label to avoid strict-mode
    // violation with the theme-switcher button (also outline/sm on this page).
    const btn = page.locator('[data-slot="button"][data-variant="outline"][data-size="sm"][aria-label="Download Offering Memorandum"]');
    await expect(btn).toBeVisible();
    // Confirm the aria-label is present (not just used as a selector shortcut).
    await expect(btn).toHaveAttribute('aria-label', 'Download Offering Memorandum');
  });

  test('section title is a native h4 heading (not a CardTitle div)', async ({ page }) => {
    // Per the REA-50 lesson: DS CardTitle renders a <div> and drops the heading role.
    // OMUploadArea must use a native <h4> so getByRole('heading') still resolves.
    const tabpanel = page.getByRole('tabpanel');
    const heading = tabpanel.getByRole('heading', { level: 4 });
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName);
    expect(tagName).toBe('H4');
  });

  test('dropzone preserves role="presentation" and aria-label', async ({ page }) => {
    const dropzone = page.locator('[role="presentation"][aria-label="File upload area (mock)"]');
    await expect(dropzone).toBeVisible();
  });

  test('DS Card border-radius resolves to DS token value (rounded-xl = 10.5px)', async ({ page }) => {
    // rounded-xl = 0.75rem at 14px root = 10.5px (same token as all other DS cards).
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('sourcing-loi page has no JS errors after OMUploadArea renders', async ({ page }) => {
    // Unresolved CSS vars and broken Button/Card imports surface as runtime errors.
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(SOURCING_LOI);
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* persona/semantic CSS vars are not in scope.
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
