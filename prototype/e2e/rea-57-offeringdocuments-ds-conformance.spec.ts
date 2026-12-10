/**
 * REA-57 browser-level conformance tests — OfferingDocuments migrated to DS
 * primitives (EmptyState, Card, Badge, Button) and dot-indicator column removed.
 *
 * Proves:
 * - "Offering Documents" heading resolves via ARIA heading role (h3, not a div)
 * - DS Card slot present in the OfferingDocuments surface
 * - Current-version status uses DS Badge tone=success (replaces the removed dot column)
 * - No "Current" column header in the table (dot column gone)
 * - DS Card border-radius resolves to real token value (not hand-rolled)
 * - No console errors on the capital-raise page
 *
 * The sponsor persona is used (app default on first load) because sponsors have
 * full capital-raise + OfferingDocuments visibility.
 */
import { test, expect } from '@playwright/test';

const CAPITAL_RAISE = '/deal/bridgewater-flats/capital-raise';

test.describe('REA-57 OfferingDocuments DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CAPITAL_RAISE);
    // Deterministic light theme so computed-style reads are theme-stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // OfferingDocuments lives behind the "Offering Documents" tab (default is LP Commitment Ledger).
    // Click the tab, then wait for the heading to confirm the panel is mounted.
    await page.getByRole('tab', { name: /Offering Documents/i }).click();
    await page.getByRole('heading', { name: /Offering Documents/i }).waitFor({ state: 'visible' });
  });

  test('Offering Documents heading resolves via ARIA role (h3, not a div)', async ({ page }) => {
    // AC2: native <h3 data-slot="card-title"> — heading role must NOT be dropped.
    // A DS CardTitle swap would render a <div> and silently lose the heading role.
    const heading = page.getByRole('heading', { name: /Offering Documents/i });
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName.toLowerCase());
    expect(tagName).toBe('h3');
  });

  test('OfferingDocuments section contains DS Card slot (not hand-rolled div)', async ({ page }) => {
    // AC1/overall: the section wrapping the document table uses DS Card.
    // A [data-slot="card"] inside the capital-raise surface proves the primitive is live.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
  });

  test('current-version Badge carries data-tone="success" (dot column replaced)', async ({ page }) => {
    // AC3: the redundant dot-indicator column was removed; the Version-cell Badge
    // remains as the sole current-version signal. data-tone="success" is required.
    const successBadge = page.locator('[data-slot="badge"][data-tone="success"]').first();
    await expect(successBadge).toBeVisible();
  });

  test('no "Current" column header in the offering-documents table', async ({ page }) => {
    // AC3: the <th>Current</th> dot-column header was removed in REA-57.
    // Query all th elements and assert none has the text "Current".
    const thCurrent = page.locator('th').filter({ hasText: /^Current$/ });
    await expect(thCurrent).toHaveCount(0);
  });

  test('DS Card border-radius resolves to real DS token value', async ({ page }) => {
    // Proves the Card is rendered by the DS (token computed, not a hand-rolled div).
    // DS Card uses rounded-xl = calc(var(--radius) + 4px).
    // --radius: 0.625rem at 14px [data-ds-root] root → 8.75px + 4px = 10.5px.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('capital-raise page renders with no DS console errors after REA-57', async ({ page }) => {
    // Catches unresolved CSS vars, missing DS primitives, or import errors.
    // Note: beforeEach already navigated and clicked the tab; just assert on errors from this session.
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    // Reload to capture all errors from a fresh page load including the tab click.
    await page.goto(CAPITAL_RAISE);
    await page.getByRole('tab', { name: /Offering Documents/i }).click();
    await page.getByRole('heading', { name: /Offering Documents/i }).waitFor({ state: 'visible' });
    const dsErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('404') && !e.includes('net::ERR'),
    );
    expect(dsErrors).toEqual([]);
  });
});
