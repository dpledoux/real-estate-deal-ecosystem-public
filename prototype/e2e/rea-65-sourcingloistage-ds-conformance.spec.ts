/**
 * REA-65 browser-level DS conformance tests — SourcingLOIStage brings
 * hand-rolled card/persona-chip equivalents into full @rede/design-system
 * conformance.
 *
 * BROWSER-LEVEL: these tests prove computed values resolve to real DS token
 * values — jsdom (the unit conformance test) only asserts CSS-var reference
 * strings, not resolved values. This spec closes the hard DS gate.
 *
 * SourcingLOIStage is a tabbed view (Sourcing | LOI) at the sourcing-loi
 * route. The Sourcing tab is active by default; LOI tab must be clicked
 * before asserting LOI-specific content.
 *
 * Route: /deal/bridgewater-flats/sourcing-loi
 */
import { test, expect } from '@playwright/test';

const SOURCING_LOI = '/deal/bridgewater-flats/sourcing-loi';

// SourcingLOIStage's internal tabs are native <button role="tab"> (no data-slot="button").
// DealPage navigation tabs are DS Buttons (data-slot="button") — filter them out.
const INTERNAL_TAB = '[role="tab"]:not([data-slot="button"])';

test.describe('REA-65 SourcingLOIStage DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(SOURCING_LOI);
    // Wait for the stage h2 — always rendered regardless of active tab.
    // The default sourcing tab renders PropertySummary/OMUploadArea (no DS Card);
    // DS Card only appears after clicking the LOI tab.
    await page.locator('h2').first().waitFor({ state: 'visible' });
  });

  test('page loads without JS errors (DS tokens fully resolve)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(SOURCING_LOI);
    await page.locator('h2').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    const root = page.locator('[data-ds-root]').first();
    await expect(root).toBeVisible();
  });

  test('DS Card border-radius resolves to real DS token value (10.5px)', async ({ page }) => {
    // DS Card uses rounded-xl = calc(var(--radius) + 4px).
    // --radius: 0.625rem at 14px root → 8.75px + 4px = 10.5px (the REAL DS value).
    // Card only appears in the LOI tab (IOI section) — click the internal LOI tab first.
    const loiTab = page.locator(INTERNAL_TAB).filter({ hasText: 'LOI' });
    await loiTab.click();
    await expect(loiTab).toHaveAttribute('aria-selected', 'true');
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('persona chip is a DS PersonaChip primitive (data-slot="persona-chip")', async ({
    page,
  }) => {
    // SourcingLOIStage renders "Viewing as…" via DS PersonaChip.
    // A hand-rolled span would lack [data-slot="persona-chip"].
    const chip = page.locator('[data-slot="persona-chip"]').first();
    await expect(chip).toBeVisible();
  });

  test('internal tab bar has two native role=tab buttons (Sourcing and LOI)', async ({ page }) => {
    // Scope to native tabs only — DealPage nav uses DS Button tabs (data-slot="button").
    const tabs = page.locator(INTERNAL_TAB);
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toHaveText('Sourcing');
    await expect(tabs.nth(1)).toHaveText('LOI');
  });

  test('Sourcing tab is active by default (aria-selected=true)', async ({ page }) => {
    const sourcingTab = page.locator(INTERNAL_TAB).filter({ hasText: 'Sourcing' });
    await expect(sourcingTab).toHaveAttribute('aria-selected', 'true');
  });

  test('clicking LOI tab switches content without JS error', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const loiTab = page.locator(INTERNAL_TAB).filter({ hasText: 'LOI' });
    await loiTab.click();
    await expect(loiTab).toHaveAttribute('aria-selected', 'true');
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('LOI tab shows DS Card wrapping LOI content', async ({ page }) => {
    const loiTab = page.locator(INTERNAL_TAB).filter({ hasText: 'LOI' });
    await loiTab.click();
    await expect(loiTab).toHaveAttribute('aria-selected', 'true');
    // LOI section uses Card+CardContent; card must still resolve to DS border-radius.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('10.5px');
  });

  test('no hardcoded hex color on PersonaChip (style.color not a # literal)', async ({
    page,
  }) => {
    // AC2: PersonaChip must not carry a hardcoded inline hex color.
    const chip = page.locator('[data-slot="persona-chip"]').first();
    await expect(chip).toBeVisible();
    const inlineColor = await chip.evaluate((el) => (el as HTMLElement).style.color);
    expect(inlineColor).not.toMatch(/^#/);
  });

  test('stage heading h2 is present and visible (ARIA role preserved)', async ({ page }) => {
    // AC4: native <h2> must not be swapped for a CardTitle <div> (REA-50 lesson).
    const heading = page.locator('h2').first();
    await expect(heading).toBeVisible();
  });
});
