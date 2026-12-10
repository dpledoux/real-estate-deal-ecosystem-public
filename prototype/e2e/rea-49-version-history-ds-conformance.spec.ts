/**
 * REA-49 acceptance — VersionHistory DS conformance (browser-level).
 *
 * Verifies that the VersionHistory modal's computed styles resolve to the
 * design system's REAL token values in a live browser — not just that the
 * source references var(--token), but that those tokens are wired and
 * evaluated correctly. Mirrors the pattern from REA-38 / NOITracker e2e.
 *
 * Route: /deal/bridgewater-flats/underwriting (Sponsor/default persona,
 * showVersionHistory=true, 3-version fixture). The version badge opens the modal.
 */
import { test, expect } from './_fixtures/console-guard';

const UNDERWRITING = '/deal/bridgewater-flats/underwriting';

test.describe('REA-49 VersionHistory — DS conformance (browser)', () => {
  test.beforeEach(async ({ page }) => {
    // Force dark color scheme so the ThemeContext resolves to dark (system pref → dark)
    // and our [data-ds-root][data-theme='light'] block does not activate.
    // Without this, Playwright's default light scheme triggers the light token override
    // added in REA-88, causing dark-value assertions to receive light values.
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(UNDERWRITING, { waitUntil: 'networkidle' });
  });

  test('version badge opens the VersionHistory modal', async ({ page }) => {
    const badge = page.getByTitle('View version history');
    await expect(badge).toBeVisible();
    await badge.dispatchEvent('click');
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
  });

  test('modal title font-size resolves to 16px (--font-size-lg token)', async ({
    page,
  }) => {
    await page.getByTitle('View version history').dispatchEvent('click');
    const h2 = page.getByRole('dialog').locator('h2').first();
    await expect(h2).toBeVisible();
    const fontSize = await h2.evaluate(
      (el) => getComputedStyle(el).fontSize,
    );
    // --font-size-lg: 16px  →  resolves to exactly 16px in-browser
    expect(fontSize).toBe('16px');
  });

  test('modal title font-weight resolves to 700 (--font-weight-bold token)', async ({
    page,
  }) => {
    await page.getByTitle('View version history').dispatchEvent('click');
    const h2 = page.getByRole('dialog').locator('h2').first();
    const weight = await h2.evaluate(
      (el) => getComputedStyle(el).fontWeight,
    );
    expect(weight).toBe('700');
  });

  test('modal card background resolves to the DS surface color (--color-surface)', async ({
    page,
  }) => {
    await page.getByTitle('View version history').dispatchEvent('click');
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    // The modal container is backdrop > card; grab the card (first child)
    const card = modal.locator('> *').first();
    const bg = await card.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    // --color-surface: #232323  →  rgb(35, 35, 35)
    expect(bg).toBe('rgb(35, 35, 35)');
  });

  test('modal preserves dialog role and aria-modal (behavior unchanged)', async ({
    page,
  }) => {
    await page.getByTitle('View version history').dispatchEvent('click');
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('aria-modal', 'true');
  });

  test('backdrop click closes the modal', async ({ page }) => {
    await page.getByTitle('View version history').dispatchEvent('click');
    await expect(page.getByRole('dialog')).toBeVisible();
    // Click the backdrop itself (the outermost element rendered before the card)
    await page.mouse.click(5, 5);
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });
});
