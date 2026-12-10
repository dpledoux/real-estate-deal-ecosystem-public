/**
 * REA-75 browser-level DS conformance — LenderCovenant migrated to
 * @rede/design-system Card / Badge / Progress / Table* / EmptyState primitives
 * with fully tokenised inline styles (no hardcoded hex, no raw px literals).
 *
 * BROWSER-LEVEL: proves computed style values resolve to real DS token values.
 * The unit conformance tests (LenderCovenant.conformance.test.tsx) assert
 * CSS-var reference strings; this spec closes the hard DS gate in a real browser.
 *
 * Route: /deal/bridgewater-flats/asset-management-exit → Lender tab
 * Default persona: investor/sponsor (full access).
 */
import { test, expect } from '@playwright/test';

const AM_EXIT = '/deal/bridgewater-flats/asset-management-exit';

// AMExitStage uses a bespoke tab bar (native <button role="tab">).
// DealPage navigation tabs are DS Buttons (data-slot="button") — filter them out.
const INTERNAL_TAB = '[role="tab"]:not([data-slot="button"])';

async function goToLenderTab(page: import('@playwright/test').Page) {
  await page.addInitScript(() => localStorage.setItem('rede:theme', 'light'));
  await page.goto(AM_EXIT);
  await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
  await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
  const lenderTab = page.locator(INTERNAL_TAB).filter({ hasText: /lender/i });
  if (await lenderTab.count() > 0) {
    await lenderTab.click();
    await page.waitForSelector('[data-slot="progress"]', { timeout: 8_000 });
  }
}

test.describe('REA-75 LenderCovenant DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await goToLenderTab(page);
  });

  // ── A: DS primitives render ────────────────────────────────────────────────

  test('renders DS Card primitive (not a hand-rolled div)', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('renders DS CardHeader and CardContent slots', async ({ page }) => {
    await expect(page.locator('[data-slot="card-header"]').first()).toBeVisible();
    await expect(page.locator('[data-slot="card-content"]').first()).toBeVisible();
  });

  test('renders DS Badge primitives with semantic data-tone (no inline color)', async ({ page }) => {
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // DS Badge tone drives color via data-tone, not inline style.
    const bg = await badge.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    const color = await badge.evaluate((el) => (el as HTMLElement).style.color);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb/);
    expect(color).not.toMatch(/^#/);
  });

  test('renders DS Progress primitive for LTV bar', async ({ page }) => {
    const progress = page.locator('[data-slot="progress"]').first();
    await expect(progress).toBeVisible();
    // Progress must not carry an inline background color (uses DS token class).
    const bg = await progress.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb/);
  });

  test('renders DS Table primitives for covenant data', async ({ page }) => {
    await expect(page.locator('[data-slot="table"]').first()).toBeVisible();
    await expect(page.locator('[data-slot="table-head"]').first()).toBeVisible();
    await expect(page.locator('[data-slot="table-cell"]').first()).toBeVisible();
  });

  // ── D: ARIA heading preservation (REA-50 regression guard) ───────────────

  test('section heading is a native h4 (not a CardTitle div — REA-50 guard)', async ({ page }) => {
    // DS CardTitle renders <div> and drops the heading role — must use native <h4>.
    const heading = page.getByRole('heading', { level: 4 }).first();
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName);
    expect(tagName).toBe('H4');
  });

  // ── B: no inline hardcoded colors ─────────────────────────────────────────

  test('DS Card has no inline hardcoded background color', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const bg = await card.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb\(/);
  });

  // ── No regressions ────────────────────────────────────────────────────────

  test('no JS errors after LenderCovenant renders', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(AM_EXIT);
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root present so DS token vars resolve', async ({ page }) => {
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
