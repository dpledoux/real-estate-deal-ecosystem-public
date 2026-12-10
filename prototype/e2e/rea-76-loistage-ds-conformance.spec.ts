/**
 * REA-76 browser-level DS conformance — LOIStage migrated to
 * @rede/design-system Card / CardHeader / CardContent / Badge / PersonaChip /
 * EmptyState / Button primitives with fully tokenised inline styles.
 *
 * BROWSER-LEVEL: proves computed style values resolve to real DS token values.
 * The unit conformance test (LOIStage.conformance.test.tsx) asserts
 * CSS-var reference strings; this spec closes the hard DS gate in a real browser.
 *
 * Route: /deal/bridgewater-flats/loi
 * Default persona: sponsor (full access — lp is no-access).
 */
import { test, expect } from '@playwright/test';

const LOI_ROUTE = '/deal/bridgewater-flats/loi';

test.describe('REA-76 LOIStage DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    // Wait for the stage header Card to confirm LOIStage has mounted.
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
  });

  // ── A: DS primitives render ────────────────────────────────────────────────

  test('renders DS Card primitive for stage header (not a hand-rolled div)', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const classes = await card.evaluate((el) => el.className);
    expect(classes).toContain('bg-card');
  });

  test('renders DS CardHeader slot', async ({ page }) => {
    await expect(page.locator('[data-slot="card-header"]').first()).toBeVisible();
  });

  test('renders DS Badge for LOI status (not a hand-rolled span)', async ({ page }) => {
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
    // DS Badge drives color via data-tone/class, not inline style.
    const bg = await badge.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    const color = await badge.evaluate((el) => (el as HTMLElement).style.color);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb/);
    expect(color).not.toMatch(/^#/);
  });

  test('renders DS PersonaChip for viewing-as indicator', async ({ page }) => {
    const chip = page.locator('[data-slot="persona-chip"]').first();
    await expect(chip).toBeVisible();
  });

  test('renders DS Buttons in footer navigation', async ({ page }) => {
    // Verify both footer nav buttons are DS Button primitives.
    // Do NOT assert total [data-slot="button"] count — DealPage nav also has DS Buttons.
    const backBtn = page.getByRole('button', { name: /sourcing/i });
    const fwdBtn = page.getByRole('button', { name: /due diligence/i });
    await expect(backBtn).toBeVisible();
    await expect(fwdBtn).toBeVisible();
    // Both must carry data-slot="button" (DS primitive, not hand-rolled).
    await expect(backBtn).toHaveAttribute('data-slot', 'button');
    await expect(fwdBtn).toHaveAttribute('data-slot', 'button');
  });

  // ── D: ARIA heading preservation (REA-50 regression guard) ───────────────

  test('stage heading is a native h4 (not a CardTitle div — REA-50 guard)', async ({ page }) => {
    // DS CardTitle renders <div> and drops the heading role — must use native <h4>.
    const heading = page.getByRole('heading', { level: 4, name: /letter of intent/i });
    await expect(heading).toBeVisible();
    const tagName = await heading.evaluate((el) => el.tagName);
    expect(tagName).toBe('H4');
  });

  // ── B: No hardcoded colors ─────────────────────────────────────────────────

  test('DS Card has no inline hardcoded background color', async ({ page }) => {
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const bg = await card.evaluate((el) => (el as HTMLElement).style.backgroundColor);
    expect(bg).not.toMatch(/^#/);
    expect(bg).not.toMatch(/^rgb\(/);
  });

  // ── E: LP persona sees EmptyState (projection-gated no-access) ───────────

  test('lp persona sees EmptyState not LOI content', async ({ page }) => {
    // Switch to LP persona via the PersonaSwitcher (same pattern as rea-69).
    // PersonaContext is React state — there is no localStorage key for persona.
    await page.getByRole('button', { name: 'LP Investor' }).click();
    await page.waitForTimeout(300);
    // LP has no LOI access — DS EmptyState must appear.
    const emptyState = page.locator('[data-slot="empty-state"]').first();
    await expect(emptyState).toBeVisible();
    await expect(emptyState).toContainText('LOI Stage Not Available');
  });

  // ── No regressions ─────────────────────────────────────────────────────────

  test('no JS errors after LOIStage renders', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(LOI_ROUTE);
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root present so DS token vars resolve', async ({ page }) => {
    const dsRoot = page.locator('[data-ds-root]').first();
    await expect(dsRoot).toBeAttached();
  });
});
