/**
 * REA-90 browser-level acceptance — /loi shows a single authoritative summary.
 *
 * Proves in a real browser, in BOTH themes (the P1c dual-theme hardening — a
 * theme-blind check is what let the Wave-2 backtest miss the light-mode break),
 * that the bespoke summary strip (`data-testid="summary-strip"`) is gone and that
 * LOITracker's DS MetricTile row is the sole summary surface on the page.
 *
 * Route: /deal/bridgewater-flats/loi
 * Default persona: sponsor (full LOI access).
 */
import { test, expect } from '@playwright/test';

const LOI_ROUTE = '/deal/bridgewater-flats/loi';
const DS_ROOT = '[data-ds-root]';
const LOI_ROOT = '[data-testid="loi-stage-root"]';
const THEMES = ['dark', 'light'] as const;

async function openLoi(page: import('@playwright/test').Page, theme: 'dark' | 'light') {
  await page.addInitScript(
    (t) => localStorage.setItem('rede:theme', t),
    theme,
  );
  await page.goto(LOI_ROUTE);
  await page.waitForSelector(DS_ROOT, { timeout: 10_000 });
  await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });
}

for (const theme of THEMES) {
  test.describe(`REA-90 /loi single authoritative summary — ${theme} theme`, () => {
    // ── AC1: the bespoke summary-strip is absent ───────────────────────────
    test(`AC1: [data-testid="summary-strip"] is absent from the rendered /loi page (${theme})`, async ({
      page,
    }) => {
      await openLoi(page, theme);
      const strip = await page.$('[data-testid="summary-strip"]');
      expect(strip, 'summary-strip must not be present in the DOM').toBeNull();
    });

    // ── AC1: the DS MetricTile row survives as the single summary ──────────
    test(`AC1: LOITracker DS MetricTile row is the single summary (${theme})`, async ({
      page,
    }) => {
      await openLoi(page, theme);
      const tiles = await page.$$('[data-slot="metric-tile"]');
      expect(
        tiles.length,
        'at least one DS MetricTile must be present',
      ).toBeGreaterThanOrEqual(1);
    });

    // ── AC2: the strip-only "Days to Close" label is gone ──────────────────
    test(`AC2: strip-only "Days to Close" label no longer appears (${theme})`, async ({
      page,
    }) => {
      await openLoi(page, theme);
      const daysToCloseEls = await page.$$('text="Days to Close"');
      expect(
        daysToCloseEls.length,
        '"Days to Close" (strip-only label) must not appear',
      ).toBe(0);
    });

    // ── Regression: no JS errors after /loi renders ────────────────────────
    test(`no JS errors after /loi renders (${theme})`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await openLoi(page, theme);
      expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
    });
  });
}
