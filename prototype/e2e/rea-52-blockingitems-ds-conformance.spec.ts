/**
 * REA-52 browser-level conformance tests — BlockingItems (right pane of the DD
 * stage) migrated to DS Badge primitives + DS typography tokens.
 *
 * These are BROWSER-LEVEL conformance tests. The companion jsdom test
 * (BlockingItems.conformance.test.tsx) can only assert CSS-var REFERENCE strings
 * (e.g. fontSize === 'var(--font-size-sm)') because jsdom does not run CSS. This
 * spec closes the HARD DS gate by booting the real app in a browser and asserting
 * the RESOLVED computed values equal the design system's REAL token values:
 *   --font-size-sm   = 12px
 *   --font-weight-bold = 700
 * A misconfigured token scale (everything collapsing to 0/inherited) would FAIL
 * here even though the jsdom reference-string test still passes.
 *
 * Route: /deal/bridgewater-flats/dd renders DDStage, whose right pane is the
 * BlockingItems panel. The Bridgewater Flats fixture seeds incomplete (blocking)
 * DD tasks, so the danger-tone count pill is present on load.
 */
import { test, expect } from '@playwright/test';

test.describe('REA-52 BlockingItems DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    // Force a deterministic light theme so computed-style reads are theme-stable.
    // Seed it via an init script that runs BEFORE the app boots — this avoids the
    // goto→evaluate→reload dance (which races an in-flight nav under parallel
    // workers: "Execution context destroyed" / "frame was detached").
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto('/deal/bridgewater-flats/dd');
    // Ensure the BlockingItems panel has rendered before per-test assertions run.
    await page.getByText('Blocking Items', { exact: true }).first().waitFor();
  });

  test('BlockingItems renders real DS Badge primitives (not hand-rolled chips)', async ({
    page,
  }) => {
    // The DS Badge emits [data-slot="badge"]. A hand-rolled <span> count pill /
    // status chip has no data-slot — its presence proves the DS primitive is used.
    const badge = page.locator('[data-slot="badge"]').first();
    await expect(badge).toBeVisible();
  });

  test('blocking tasks surface a danger-tone DS Badge', async ({ page }) => {
    // STATUS_TONE maps blocked->danger and the header count-pill is danger while
    // items are open. data-tone="danger" is set ONLY by the DS Badge component,
    // so this proves the tone travels through the primitive, not a literal color.
    const dangerBadge = page.locator('[data-slot="badge"][data-tone="danger"]').first();
    await expect(dangerBadge).toBeVisible();
  });

  test('header title font-size resolves to the REAL --font-size-sm value (12px)', async ({
    page,
  }) => {
    // headerTitle uses inline style fontSize: 'var(--font-size-sm)'. In jsdom that
    // string is all we can see; here the browser resolves the var to its token
    // value. --font-size-sm = 12px in tokens.css → the resolved value must be 12px.
    const title = page.getByText('Blocking Items', { exact: true }).first();
    await expect(title).toBeVisible();
    const fontSize = await title.evaluate((el) => getComputedStyle(el).fontSize);
    expect(fontSize).toBe('12px');
  });

  test('header title font-weight resolves to the REAL --font-weight-bold value (700)', async ({
    page,
  }) => {
    // headerTitle uses inline style fontWeight: 'var(--font-weight-bold)'.
    // --font-weight-bold = 700 in tokens.css → the resolved computed weight is 700.
    const title = page.getByText('Blocking Items', { exact: true }).first();
    await expect(title).toBeVisible();
    const fontWeight = await title.evaluate((el) => getComputedStyle(el).fontWeight);
    expect(fontWeight).toBe('700');
  });

  test('task title font-size resolves to the REAL --font-size-base value (13px)', async ({
    page,
  }) => {
    // Each task title uses inline style fontSize: 'var(--font-size-base)'.
    // --font-size-base = 13px in tokens.css. A collapsed/misconfigured token scale
    // (e.g. everything at 0px or inherited) would FAIL this assertion. We locate a
    // known fixture task title by its exact text (a stable, semantic locator —
    // NOT a positional span index that could land on a Badge's text-xs span).
    const taskTitle = page.getByText('HVAC Re-Inspection — 8 Failed Units', {
      exact: true,
    });
    await expect(taskTitle).toBeVisible();
    const fontSize = await taskTitle.evaluate((el) => getComputedStyle(el).fontSize);
    expect(fontSize).toBe('13px');
  });
});
