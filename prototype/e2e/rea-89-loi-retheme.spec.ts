/**
 * REA-89 browser-level re-theme conformance — LOI page re-themes with the shell.
 *
 * Proves what jsdom physically cannot: that `--color-bg` on the LOI stage root
 * resolves to the correct per-theme hex via getComputedStyle in a real browser.
 * The unit suite (LOIStage.retheme.conformance.test.ts) parses the CSS source
 * and seeds an `it.fails` computed-style sensor; this spec is that sensor made green.
 *
 * Route: /deal/bridgewater-flats/loi
 * Default persona: sponsor (full LOI access).
 *
 * Real --color-bg values (prototype/src/styles/tokens.css):
 *   dark  :root                    #1a1a1a → rgb(26, 26, 26)
 *   light [data-ds-root][data-theme='light']  #f5f0e6 → rgb(245, 240, 230)
 */
import { test, expect } from '@playwright/test';

const LOI_ROUTE = '/deal/bridgewater-flats/loi';
const DS_ROOT = '[data-ds-root]';
const LOI_ROOT = '[data-testid="loi-stage-root"]';
const STORAGE_KEY = 'rede:theme';

// Real computed rgb() equivalents of the --color-bg token in each theme.
const DARK_BG = 'rgb(26, 26, 26)';   // #1a1a1a
const LIGHT_BG = 'rgb(245, 240, 230)'; // #f5f0e6

test.describe('REA-89 LOI re-theme conformance', () => {
  // ── A: LOI stage root is present and stable ──────────────────────────────

  test('data-testid="loi-stage-root" is present in the rendered LOI page', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'dark'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(DS_ROOT, { timeout: 10_000 });
    await page.waitForSelector('[data-slot="card"]', { timeout: 10_000 });

    const root = page.locator(LOI_ROOT);
    await expect(root).toBeVisible();
  });

  // ── B: Computed background-color resolves to the dark token (dark theme) ─

  test('LOI stage root background resolves to dark token (#1a1a1a) in dark theme', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'dark'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });

    const bg = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`no element for ${sel}`);
      return getComputedStyle(el).backgroundColor;
    }, LOI_ROOT);

    expect(bg).toBe(DARK_BG);
  });

  // ── C: Computed background-color resolves to the light token (light theme) ─

  test('LOI stage root background resolves to light token (#f5f0e6) in light theme', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });

    const bg = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`no element for ${sel}`);
      return getComputedStyle(el).backgroundColor;
    }, LOI_ROOT);

    expect(bg).toBe(LIGHT_BG);
  });

  // ── D: Light ≠ Dark (the re-theme flip is real) ──────────────────────────

  test('LOI stage root background differs between light and dark themes', async ({
    page,
  }) => {
    // IMPORTANT: do NOT use addInitScript here — it registers a callback that fires
    // on EVERY navigation (including subsequent gotos), so a 'dark' init script would
    // override the 'light' localStorage set below. Use page.evaluate + page.goto instead:
    // page.evaluate sets localStorage in the current page context; a same-origin goto
    // preserves it without running any registered init scripts.

    // Dark: navigate to root to establish the origin context, set theme, then go to LOI.
    await page.goto('/');
    await page.evaluate((k) => window.localStorage.setItem(k, 'dark'), STORAGE_KEY);
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });
    const darkBg = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`no element for ${sel}`);
      return getComputedStyle(el).backgroundColor;
    }, LOI_ROOT);

    // Light: set in current page's localStorage, then navigate back to LOI (same origin
    // → localStorage persists, no addInitScript to override it).
    await page.evaluate((k) => window.localStorage.setItem(k, 'light'), STORAGE_KEY);
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });
    const lightBg = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`no element for ${sel}`);
      return getComputedStyle(el).backgroundColor;
    }, LOI_ROOT);

    expect(darkBg).toBe(DARK_BG);
    expect(lightBg).toBe(LIGHT_BG);
    expect(darkBg).not.toBe(lightBg);
  });

  // ── E: Cascade safety — LOI subtree carries no data-theme / data-ds-root ─
  // (guards the REA-35 invariant; theme boundary lives on DealPage only)

  test('LOI subtree declares no data-theme or data-ds-root (REA-35 cascade invariant)', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });

    const innerThemeCount = await page.evaluate((loiSel) => {
      const loi = document.querySelector(loiSel);
      if (!loi) throw new Error(`no element for ${loiSel}`);
      return loi.querySelectorAll('[data-theme],[data-ds-root]').length;
    }, LOI_ROOT);

    expect(innerThemeCount, 'LOI subtree must have no data-theme or data-ds-root').toBe(0);
  });

  // ── No regressions ────────────────────────────────────────────────────────

  test('no JS errors after LOI page renders in light theme', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(LOI_ROUTE);
    await page.waitForSelector(DS_ROOT, { timeout: 10_000 });
    await page.waitForSelector(LOI_ROOT, { timeout: 10_000 });

    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });
});
