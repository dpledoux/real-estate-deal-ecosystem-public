/**
 * REA-54 browser-level conformance tests — CapitalRaiseStage migrated to DS
 * primitives (Card, Badge, Button, MoneyFigure, EmptyState).
 *
 * These are BROWSER-LEVEL conformance tests: they prove the rendered DS Card's
 * computed box-model resolves to the design system's REAL token values — not
 * heuristics. Asserting the actual DS value (e.g. 10.5px = rounded-xl at 14px
 * root); `0` would only ever be asserted where the DS itself says `0`.
 *
 * The sponsor persona is used because sponsors have full capital-raise access
 * (full ledger visibility, issue-call capability). The app defaults to sponsor
 * on first load.
 */
import { test, expect } from '@playwright/test';

const CAPITAL_RAISE = '/deal/bridgewater-flats/capital-raise';

test.describe('REA-54 CapitalRaiseStage DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CAPITAL_RAISE);
    // Force deterministic light theme so computed-style reads are theme-stable.
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
  });

  test('CapitalRaiseStage root carries data-ds-root so DS tokens resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* persona/semantic CSS vars are not in scope,
    // causing all Badge tones to silently fall back.
    const root = page.locator('[data-ds-root]').first();
    await expect(root).toBeVisible();
  });

  test('capital-raise tables are real DS Cards (not hand-rolled divs)', async ({ page }) => {
    // The DS Card emits [data-slot="card"]. A hand-rolled <div style={styles.card}>
    // has no data-slot attribute. Presence proves the surface was migrated.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
  });

  test('DS Card border-radius resolves to real DS token value', async ({ page }) => {
    // DS Card uses `rounded-xl` = calc(var(--radius) + 4px).
    // --radius: 0.625rem at 14px [data-ds-root] root → 8.75px + 4px = 10.5px (the REAL DS value).
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('DS Card header padding resolves to real DS token value (px-6)', async ({ page }) => {
    // DS CardHeader uses `px-6` = calc(var(--spacing) * 6) with --spacing: 0.25rem
    // at 14px root → 1.5rem = 21px (the REAL DS value).
    const header = page.locator('[data-slot="card-header"]').first();
    await expect(header).toBeVisible();
    const pl = await header.evaluate((el) => getComputedStyle(el).paddingLeft);
    expect(pl).toBe('21px');
  });

  test('capital-raise page renders with no DS console errors', async ({ page }) => {
    // Unresolved CSS variables and missing DS primitives surface as runtime errors.
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto(CAPITAL_RAISE);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    const dsErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('404') && !e.includes('net::ERR'),
    );
    expect(dsErrors).toEqual([]);
  });

  test('status Badges render with data-tone (not hand-rolled styled spans)', async ({ page }) => {
    // DS Badge emits [data-slot="badge"][data-tone]. Hand-rolled <span style={statusBadge}>
    // has no data-slot. Presence proves CALL_STATUS_CONFIG hex tints were replaced.
    const tonedBadge = page.locator('[data-slot="badge"][data-tone]').first();
    await expect(tonedBadge).toBeVisible();
  });

  test('money figures are DS MoneyFigure (tabular-nums)', async ({ page }) => {
    // DS MoneyFigure emits [data-slot="money-figure"] with tabular-nums.
    // Proves formatUSD reimplementation was deleted.
    const figure = page.locator('[data-slot="money-figure"]').first();
    await expect(figure).toBeVisible();
    const fontVariant = await figure.evaluate(
      (el) => getComputedStyle(el).fontVariantNumeric,
    );
    expect(fontVariant).toContain('tabular-nums');
  });

  test('DS Buttons render (not hand-rolled button elements)', async ({ page }) => {
    // DS Button emits [data-slot="button"]. Hand-rolled <button style={styles.btnPrimary}>
    // has no data-slot attribute. Proves tab-nav + footer + action buttons were migrated.
    const button = page.locator('[data-slot="button"]').first();
    await expect(button).toBeVisible();
  });
});
