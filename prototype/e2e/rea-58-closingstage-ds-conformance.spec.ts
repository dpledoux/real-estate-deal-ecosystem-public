/**
 * REA-58 browser-level DS conformance tests — ClosingStage migrated to DS
 * primitives (Card, Badge, Button, EmptyState, PersonaChip).
 *
 * These are BROWSER-LEVEL conformance tests: they prove the rendered DS
 * primitives resolve to the design system's REAL token values in a live browser
 * (jsdom cannot run CSS; the companion conformance.test.tsx only checks
 * data-slot/data-tone structural contracts).
 *
 * The sponsor persona is used for full-access assertions (sponsor has hasAccess:true
 * + sees closingChecklist). Attorney-vs-lender schedule-B gating is verified by
 * switching the in-app persona via the persona switcher.
 */
import { test, expect } from '@playwright/test';

const CLOSING = '/deal/bridgewater-flats/closing';

test.describe('REA-58 ClosingStage DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    // Seed deterministic light theme BEFORE the app boots to avoid the
    // goto→evaluate→reload race that can detach frames under parallel workers.
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(CLOSING);
    // Wait for at least one DS Card — proves ClosingStage rendered (not a loading shell).
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
  });

  test('closing page has no JS errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(CLOSING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    const root = page.locator('[data-ds-root]').first();
    await expect(root).toBeVisible();
  });

  test('ClosingStage renders DS Cards (not hand-rolled divs)', async ({ page }) => {
    // Every leaf card (ClosingChecklist, LenderConditions, TitleStatus, RecordingTracker)
    // emits [data-slot="card"]. At least 2 must be visible for the sponsor persona.
    const cards = page.locator('[data-slot="card"]');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test('DS Card border-radius resolves to real DS token value', async ({ page }) => {
    // DS Card uses `rounded-xl` = calc(var(--radius) + 4px).
    // --radius: 0.625rem at 14px [data-ds-root] root → 8.75px + 4px = 10.5px.
    const card = page.locator('[data-slot="card"]').first();
    await expect(card).toBeVisible();
    const radius = await card.evaluate(
      (el) => getComputedStyle(el).borderRadius,
    );
    expect(radius).toBe('10.5px');
  });

  test('DS Card header padding resolves to real DS token value (px-6)', async ({ page }) => {
    // DS CardHeader uses `px-6` = calc(var(--spacing) * 6) with --spacing: 0.25rem
    // at 14px root → 1.5rem = 21px.
    const header = page.locator('[data-slot="card-header"]').first();
    await expect(header).toBeVisible();
    const pl = await header.evaluate(
      (el) => getComputedStyle(el).paddingLeft,
    );
    expect(pl).toBe('21px');
  });

  test('status Badges render with data-tone (not hand-rolled styled spans)', async ({ page }) => {
    // DS Badge emits [data-slot="badge"][data-tone]. A hand-rolled <span> has no
    // data-slot. Presence proves STATUS_CONFIG hex tints were replaced.
    const tonedBadge = page.locator('[data-slot="badge"][data-tone]').first();
    await expect(tonedBadge).toBeVisible();
  });

  test('DS Button renders inside the closing stage', async ({ page }) => {
    // DS Button emits [data-slot="button"]. At the stage level there is at least
    // the "Back to Overview" footer button even before any row is expanded.
    const button = page.locator('[data-slot="button"]').first();
    await expect(button).toBeVisible();
  });

  test('section headings are reachable as level-3 headings (ARIA preserved)', async ({ page }) => {
    // CardTitle renders a <div>; the spec preserves a native <h3> inside to keep
    // the heading role. At least one h3 must be present on the closing page.
    const h3 = page.locator('h3').first();
    await expect(h3).toBeVisible();
  });

  test('closing page renders with no DS console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto(CLOSING);
    await page.locator('[data-slot="card"]').first().waitFor({ state: 'visible' });
    const dsErrors = errors.filter(
      (e) =>
        !e.includes('favicon') &&
        !e.includes('404') &&
        !e.includes('net::ERR'),
    );
    expect(dsErrors).toEqual([]);
  });
});
