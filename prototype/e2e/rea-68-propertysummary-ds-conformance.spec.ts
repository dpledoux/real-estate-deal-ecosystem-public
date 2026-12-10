/**
 * REA-68 browser-level DS conformance — PropertySummary migrated to DS
 * Card / CardHeader / CardContent / Badge primitives with fully tokenised
 * inline styles (no hardcoded hex, no raw px literals).
 *
 * PropertySummary lives on the Sourcing + LOI stage tab.
 */
import { test, expect } from '@playwright/test';

const SOURCING_LOI = '/deal/bridgewater-flats/sourcing-loi';

test.describe('REA-68 PropertySummary DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SOURCING_LOI);
    // Force deterministic light theme so computed-style reads are stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
  });

  test('PropertySummary renders DS Card primitive (not a hand-rolled div)', async ({ page }) => {
    // A real DS <Card> carries data-slot="card" + bg-card class.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('PropertySummary renders DS CardHeader and CardContent slots', async ({ page }) => {
    const header = page.locator('[data-slot="card-header"]').first();
    const content = page.locator('[data-slot="card-content"]').first();
    await expect(header).toBeVisible();
    await expect(content).toBeVisible();
  });

  test('asset-class badge is a DS Badge (not a hand-rolled span)', async ({ page }) => {
    // The REA-68 change replaces the inline-styled span with DS <Badge variant="outline">.
    // A DS Badge carries data-slot="badge".
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // Badge must NOT carry an inline hex background (the whole point of the DS swap).
    const bgColor = await badge.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    expect(bgColor).not.toMatch(/^#/);
    expect(bgColor).not.toMatch(/^rgb/);
  });

  test('property name is rendered as a native h3 heading (not a CardTitle div)', async ({ page }) => {
    // Per the REA-50 lesson: DS CardTitle renders a <div> and drops the heading role.
    // PropertySummary must use a native <h3> so getByRole('heading') still resolves.
    // Scope to the tabpanel — the deal header also has an h3 in the banner, so a
    // page-wide strict query would resolve to 2 elements.
    const tabpanel = page.getByRole('tabpanel');
    const heading = tabpanel.getByRole('heading', { level: 3 });
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName);
    expect(tagName).toBe('H3');
  });

  test('stat grid preserves role="group" aria-label="Property summary"', async ({ page }) => {
    const group = page.getByRole('group', { name: /property summary/i });
    await expect(group).toBeVisible();
  });

  test('DS Card border-radius resolves to DS token value (rounded-xl = 10.5px)', async ({ page }) => {
    // rounded-xl = 0.75rem at 14px root = 10.5px (same token as all other DS cards).
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('sourcing-loi page has no JS errors after PropertySummary renders', async ({ page }) => {
    // Unresolved CSS vars and broken Badge imports surface as runtime errors.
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
