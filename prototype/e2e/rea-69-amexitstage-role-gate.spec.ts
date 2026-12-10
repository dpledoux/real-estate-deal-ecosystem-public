/**
 * REA-69 browser-level — projection-based LP-view gate in AMExitStage.
 *
 * The fix replaces `viewer.role === 'lp'` with `projection.lpSummary !== undefined`.
 * These tests exercise the gate at runtime to prove the correct tabs and content
 * surface for each persona class: sponsor (full), LP (distributions-only), and
 * a no-access role (broker → EmptyState).
 *
 * Route: /deal/bridgewater-flats/asset-management-exit
 */
import { test, expect } from '@playwright/test';

const AM_EXIT = '/deal/bridgewater-flats/asset-management-exit';

// AMExitStage uses bespoke role="tab" buttons (not DS Tabs).
// DealPage navigation tabs are DS Buttons (data-slot="button") — filter them out.
const INTERNAL_TAB = '[role="tab"]:not([data-slot="button"])';

test.describe('REA-69 AMExitStage — projection-based LP-view gate', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(AM_EXIT);
    await page.waitForSelector('[data-ds-root]', { timeout: 10_000 });
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });
  });

  test('sponsor sees full stage (3 tabs, no EmptyState gate)', async ({ page }) => {
    // Default persona is sponsor/investor.
    const tabs = page.locator(INTERNAL_TAB);
    await expect(tabs.first()).toBeVisible();
    const count = await tabs.count();
    expect(count).toBeGreaterThanOrEqual(3);
    // No access-gate EmptyState blocking content.
    await expect(page.getByText(/not available/i)).not.toBeVisible();
  });

  test('LP persona: Distributions tab only, LP summary card present', async ({ page }) => {
    // Switch to LP persona via the PersonaSwitcher.
    await page.getByRole('button', { name: 'LP Investor' }).click();
    // Wait for the view to re-render.
    await page.waitForTimeout(300);

    // LP sees exactly one internal tab (Distributions).
    const tabs = page.locator(INTERNAL_TAB);
    const count = await tabs.count();
    expect(count).toBe(1);
    await expect(tabs.first()).toContainText(/distribution/i);

    // LP summary card must be present (confirms projection.lpSummary !== undefined path).
    await expect(page.getByText(/LP Investor Summary/i)).toBeVisible();

    // No access-gate EmptyState for LP.
    await expect(page.getByText(/not available/i)).not.toBeVisible();
  });

  test('broker persona: no-access EmptyState (projection.hasAccess = false)', async ({ page }) => {
    await page.getByRole('button', { name: 'Broker' }).click();
    await page.waitForTimeout(300);

    // Broker has no access — DS EmptyState must appear.
    await expect(page.locator('[data-slot="empty-state"]')).toBeVisible();
    await expect(page.getByText(/not available/i)).toBeVisible();

    // No internal tabs visible when gated.
    const tabs = page.locator(INTERNAL_TAB);
    expect(await tabs.count()).toBe(0);
  });

  test('no JS errors while switching between personas', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.getByRole('button', { name: 'LP Investor' }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Broker' }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Sponsor' }).click();
    await page.waitForTimeout(300);

    const fatal = errors.filter((e) => !e.includes('ResizeObserver'));
    expect(fatal).toHaveLength(0);
  });
});
