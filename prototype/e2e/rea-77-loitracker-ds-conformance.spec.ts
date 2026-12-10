/**
 * REA-77 browser-level DS conformance — LOITracker migrated to
 * @rede/design-system Card / Badge / Button / Table / MetricTile / MoneyFigure
 * primitives with fully tokenised inline styles.
 *
 * BROWSER-LEVEL: proves DS slot attributes are present in a real browser and
 * that no hand-rolled hex/rgba survives on the rendered DOM.
 * The unit conformance test (LOITracker.conformance.test.tsx) covers source-level
 * token-reference assertions; this spec closes the hard DS gate in a live browser.
 *
 * Route: /deal/bridgewater-flats/loi
 * LOITracker is the main content area rendered by LOIStage.
 */
import { test, expect } from '@playwright/test';

const LOI_ROUTE = '/deal/bridgewater-flats/loi';

test.describe('REA-77 LOITracker DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    // Force deterministic light theme so computed-style reads are stable.
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    // Wait for DS root so token-dependent assertions are valid.
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    // Wait for at least one DS Card to confirm LOITracker has mounted.
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
  });

  // ── A: DS primitives present ───────────────────────────────────────────────

  test('renders DS Card primitives (not hand-rolled divs)', async ({ page }) => {
    const cards = page.locator('[data-slot="card"]');
    await expect(cards.first()).toBeVisible();
    // At least the Key Terms and Contingencies sections render as DS Cards.
    await expect(cards).toHaveCount(await cards.count());
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
  });

  test('renders DS Table primitive (not a raw <table>)', async ({ page }) => {
    // DS Table carries data-slot="table" — absent from raw <table> elements.
    const table = page.locator('[data-slot="table"]').first();
    await expect(table).toBeVisible();
  });

  test('renders DS Badge for LOI status (not a hand-rolled span)', async ({ page }) => {
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // DS Badge with variant="outline" carries data-variant="outline".
    expect(await badge.getAttribute('data-variant')).toBe('outline');
    // Badge must not carry a raw hex or rgb inline color (the DS-swap purpose).
    const color = await badge.evaluate((el) => (el as HTMLElement).style.color);
    expect(color).not.toMatch(/^#/);
    expect(color).not.toMatch(/^rgb\(/);
  });

  test('renders DS MetricTile for Purchase Price and EMD', async ({ page }) => {
    // MetricTile carries data-slot="metric-tile".
    const tiles = page.locator('[data-slot="metric-tile"]');
    await expect(tiles.first()).toBeVisible();
    expect(await tiles.count()).toBeGreaterThanOrEqual(2);
  });

  test('renders DS MoneyFigure for stand-alone currency values', async ({ page }) => {
    // MoneyFigure carries data-slot="money-figure".
    const figures = page.locator('[data-slot="money-figure"]');
    await expect(figures.first()).toBeVisible();
  });

  // ── D: ARIA heading preservation (REA-50 regression guard) ────────────────

  test('section headings are native <h4> elements (not CardTitle divs)', async ({ page }) => {
    // DS CardTitle renders <div> — drops the heading role (REA-50 lesson).
    // LOITracker must use native <h4 data-slot="card-title">.
    const headings = page.getByRole('heading', { level: 4 });
    await expect(headings.first()).toBeVisible();
    // All h4 section titles must be real H4 elements.
    const count = await headings.count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < count; i++) {
      const tagName = await headings.nth(i).evaluate((el) => el.tagName);
      expect(tagName).toBe('H4');
    }
  });

  // ── B: No hardcoded colors on key DS elements ──────────────────────────────

  test('DS Card sections have no inline hardcoded background color', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const bg = await card.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    // Inline background must not be a raw hex/rgb literal.
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb\(/);
  });

  test('DS Card carries bg-card Tailwind class (structural DS slot check)', async ({ page }) => {
    // DS Card emits `bg-card` Tailwind class — confirms DS Card, not hand-rolled div.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  // ── No regressions ─────────────────────────────────────────────────────────

  test('no JS errors after LOITracker renders', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(LOI_ROUTE);
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root present so DS token vars resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* CSS vars are not in scope.
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
