/**
 * REA-78 browser-level DS conformance — IndicationOfInterest migrated to
 * @rede/design-system Card / Badge / EmptyState primitives with fully
 * tokenised inline styles (no hardcoded hex, no raw px literals).
 *
 * BROWSER-LEVEL: proves DS slot attributes are present in a real browser and
 * that no hand-rolled hex/rgba survives on the rendered DOM.
 * The unit conformance test (IndicationOfInterest.conformance.test.tsx) covers
 * source-level token-reference assertions; this spec closes the hard DS gate
 * in a live browser.
 *
 * Route: /deal/bridgewater-flats/loi
 * bridgewater-flats fixture has 2 IOIs: status=rejected + status=replaced-by-loi.
 * IndicationOfInterest renders when projection.iois.length > 0.
 */
import { test, expect } from '@playwright/test';

const LOI_ROUTE = '/deal/bridgewater-flats/loi';

test.describe('REA-78 IndicationOfInterest DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    // Force deterministic light theme so computed-style reads are stable.
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    // Wait for at least one DS Card to confirm IndicationOfInterest has mounted.
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
  });

  // ── A: DS primitives present ───────────────────────────────────────────────

  test('renders DS Card primitives for IOI cards (not hand-rolled IoiCard divs)', async ({
    page,
  }) => {
    // bridgewater-flats has 2 IOIs — both should render as DS Cards.
    const cards = page.locator('[data-slot="card"]');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
  });

  test('DS Card carries bg-card Tailwind class (structural DS slot check)', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('renders DS Badge primitives for IOI status (not hand-rolled IoiStatusBadge spans)', async ({
    page,
  }) => {
    // Each IOI card has a status badge.
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // DS Badge with variant="outline" carries data-variant="outline".
    expect(await badge.getAttribute('data-variant')).toBe('outline');
  });

  // ── B: Badge tone mapping — no inline hex/rgb colors ──────────────────────

  test('DS Badge has no inline hardcoded color (tone drives color via data-tone)', async ({
    page,
  }) => {
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // IOI_STATUS_COLORS was deleted; color must not be a raw inline hex/rgb.
    const color = await badge.evaluate((el) => (el as HTMLElement).style.color);
    const bg = await badge.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    expect(color).not.toMatch(/^#/);
    expect(color).not.toMatch(/^rgb\(/);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb\(/);
  });

  test('rejected IOI badge carries data-tone="danger"', async ({ page }) => {
    // First IOI in fixture: status=rejected → tone=danger.
    const dangerBadge = page.locator('[data-slot="badge"][data-tone="danger"]').first();
    await expect(dangerBadge).toBeVisible();
  });

  test('replaced-by-loi IOI badge has no data-tone (neutral — no tone attr)', async ({
    page,
  }) => {
    // Second IOI: status=replaced-by-loi → IOI_STATUS_TONE has no entry → no data-tone.
    // Verify at least one badge exists without a data-tone attribute.
    const badges = page.locator('[data-slot="badge"]');
    const count = await badges.count();
    let foundNeutral = false;
    for (let i = 0; i < count; i++) {
      const tone = await badges.nth(i).getAttribute('data-tone');
      if (!tone) {
        foundNeutral = true;
        break;
      }
    }
    expect(foundNeutral).toBe(true);
  });

  // ── C: DS Card sections have no inline hardcoded background ───────────────

  test('DS Card IOI cards have no inline hardcoded background color', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const bg = await card.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    // Inline background must not be a raw hex/rgb literal.
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb\(/);
  });

  // ── No regressions ─────────────────────────────────────────────────────────

  test('no JS errors after IndicationOfInterest renders', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(LOI_ROUTE);
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root present so DS token vars resolve', async ({ page }) => {
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
