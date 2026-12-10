/**
 * REA-35 acceptance tests — System/Light/Dark theme switcher riding DS tokens.
 *
 * These are BROWSER-LEVEL acceptance tests (the unit/jsdom suites under
 * `src/**` cover provider logic in isolation). They prove the user story
 * end-to-end against the real `/` portfolio dashboard, including the two
 * things jsdom physically cannot prove:
 *   - AC 3: `data-theme` lives on the SAME node that carries `data-ds-root`,
 *     and NEVER on `<html>` (the gaming guard).
 *   - AC 5/6: the DS tokens (`--ds-bg`, `--ds-border`) and the rendered
 *     control's computed box-model (`background-color`, `border-color`)
 *     resolve to the design system's REAL per-theme values via getComputedStyle.
 *
 * Real token values (design-system/src/styles/ds-tokens.css):
 *   light  --ds-bg     #f5f0e6  → rgb(245, 240, 230)
 *   dark   --ds-bg     #191816  → rgb(25, 24, 22)
 *   light  --ds-border #d6cdb8  → rgb(214, 205, 184)
 *   dark   --ds-border #3b3935  → rgb(59, 57, 53)
 * The DS `Button variant="outline"` resolves background-color FROM
 * `--background` (← --ds-bg) and border-color FROM `--border` (← --ds-border),
 * so it is a faithful witness of the active theme.
 */
import { expect, test, type Page } from '@playwright/test';

const DS_ROOT = '[data-ds-root]';
const SWITCHER = 'button[data-slot="button"][aria-label^="Theme:"]';

// Real DS token values, as computed rgb() — the only acceptable assertions.
// `0` only where the DS says `0`; we assert the actual color, never a heuristic.
const LIGHT_BG = 'rgb(245, 240, 230)'; // #f5f0e6
const DARK_BG = 'rgb(25, 24, 22)'; //    #191816
const LIGHT_BORDER = 'rgb(214, 205, 184)'; // #d6cdb8
const DARK_BORDER = 'rgb(59, 57, 53)'; //   #3b3935

const STORAGE_KEY = 'rede:theme';

/** Read a CSS custom property off the live [data-ds-root] node. */
function readVar(page: Page, prop: string): Promise<string> {
  return page.evaluate((name) => {
    const root = document.querySelector('[data-ds-root]');
    if (root === null) throw new Error('no [data-ds-root] on page');
    return getComputedStyle(root).getPropertyValue(name).trim();
  }, prop);
}

/** Read a computed box-model property (e.g. background-color) off a selector. */
function readComputed(page: Page, selector: string, prop: string): Promise<string> {
  return page.evaluate(
    ([sel, name]) => {
      const el = document.querySelector(sel);
      if (el === null) throw new Error(`no element for selector ${sel}`);
      return getComputedStyle(el).getPropertyValue(name).trim();
    },
    [selector, prop] as const,
  );
}

/**
 * Fresh load with a clean localStorage so System is the default preference.
 *
 * We must NOT use addInitScript to clear storage — that runs on EVERY
 * navigation (including reloads), which would defeat the persistence/restore
 * assertions. Instead: navigate once, clear storage in-page, then reload so the
 * provider re-reads a clean (= System) preference. Subsequent reload()s in a
 * test then preserve whatever the test wrote.
 */
async function gotoClean(page: Page) {
  await page.goto('/');
  await page.evaluate((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }, STORAGE_KEY);
  await page.reload();
  await page.waitForSelector(`${DS_ROOT}[data-theme]`);
}

// ─── AC 1 — ThemeProvider mounted at app root as single source of theme state ──
test('AC 1: ThemeProvider drives a single data-ds-root carrying data-theme', async ({
  page,
}) => {
  await gotoClean(page);

  // The provider is mounted (main.tsx wraps the router in <ThemeProvider>): the
  // dashboard's data-ds-root wrapper consumes `resolved` and so carries a
  // concrete data-theme. If the provider were absent useTheme() throws and the
  // page would never render the root.
  const root = page.locator(DS_ROOT);
  await expect(root).toHaveCount(1);
  const theme = await root.getAttribute('data-theme');
  expect(theme, 'data-theme must be a resolved theme').toMatch(/^(light|dark)$/);
});

// ─── AC 2 — header control cycles System→Light→Dark, persists, restores ───────
test('AC 2: control cycles System→Light→Dark and persists across reload', async ({
  page,
}) => {
  await gotoClean(page);
  const control = page.locator(SWITCHER);

  // Default (clean storage) = System.
  await expect(control).toHaveAttribute('aria-label', /Theme: System\./);

  // Click 1 → Light.
  await control.click();
  await expect(control).toHaveAttribute('aria-label', /Theme: Light\./);
  // Click 2 → Dark.
  await control.click();
  await expect(control).toHaveAttribute('aria-label', /Theme: Dark\./);
  // Click 3 → back to System (full cycle).
  await control.click();
  await expect(control).toHaveAttribute('aria-label', /Theme: System\./);

  // Persist proof: set Dark, then reload and confirm it is restored.
  await control.click(); // System → Light
  await control.click(); // Light → Dark
  await expect(control).toHaveAttribute('aria-label', /Theme: Dark\./);
  expect(await page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY)).toBe(
    'dark',
  );

  await page.reload();
  await page.waitForSelector(`${DS_ROOT}[data-theme]`);
  const restored = page.locator(SWITCHER);
  await expect(restored).toHaveAttribute('aria-label', /Theme: Dark\./);
  // And the resolved theme on the DS root is dark after restore.
  await expect(page.locator(`${DS_ROOT}[data-theme="dark"]`)).toHaveCount(1);
});

// ─── AC 3 — data-theme on the data-ds-root node, NEVER on <html> (game guard) ─
test('AC 3: data-theme rides data-ds-root; <html> never carries it', async ({
  page,
}) => {
  await gotoClean(page);

  // The SAME element carries both attributes.
  const both = await page.evaluate(() => {
    const root = document.querySelector('[data-ds-root]');
    return {
      hasDsRoot: root?.hasAttribute('data-ds-root') ?? false,
      themeOnRoot: root?.getAttribute('data-theme') ?? null,
      htmlHasTheme: document.documentElement.hasAttribute('data-theme'),
      htmlTheme: document.documentElement.getAttribute('data-theme'),
    };
  });

  expect(both.hasDsRoot, 'data-ds-root node must exist').toBe(true);
  expect(both.themeOnRoot, 'data-theme must ride the data-ds-root node').toMatch(
    /^(light|dark)$/,
  );
  // The gaming guard: <html> must NOT carry data-theme (else DS scoping breaks).
  expect(both.htmlHasTheme, '<html> must NOT carry data-theme').toBe(false);
  expect(both.htmlTheme).toBeNull();
});

// ─── AC 4 — System follows prefers-color-scheme and updates live (no reload) ──
test('AC 4: System mode follows prefers-color-scheme live, without reload', async ({
  page,
}) => {
  // Default preference is System (clean storage). Start in OS dark.
  await page.emulateMedia({ colorScheme: 'dark' });
  await gotoClean(page);
  await expect(page.locator(SWITCHER)).toHaveAttribute('aria-label', /Theme: System\./);
  await expect(page.locator(`${DS_ROOT}[data-theme="dark"]`)).toHaveCount(1);

  // Flip the OS preference to light — NO reload — the resolved theme must follow.
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator(`${DS_ROOT}[data-theme="light"]`)).toHaveCount(1);

  // And back to dark, still live.
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator(`${DS_ROOT}[data-theme="dark"]`)).toHaveCount(1);

  // Confirm preference stayed System the whole time (we never clicked).
  await expect(page.locator(SWITCHER)).toHaveAttribute('aria-label', /Theme: System\./);
});

// ─── AC 5 — DS token computed-style proof: --ds-bg = real per-theme values ────
test('AC 5: --ds-bg resolves to the real light/dark DS values via getComputedStyle', async ({
  page,
}) => {
  // Force a deterministic LIGHT start regardless of OS: cycle to explicit Light.
  await gotoClean(page);
  const control = page.locator(SWITCHER);
  // Get to Light explicitly (System → Light is one click on a clean load).
  await page.evaluate((k) => window.localStorage.setItem(k, 'light'), STORAGE_KEY);
  await page.reload();
  await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

  // Light: --ds-bg must be exactly #f5f0e6.
  expect(await readVar(page, '--ds-bg')).toBe('#f5f0e6');
  // And the rendered surface (data-ds-root) computes that exact background-color.
  expect(await readComputed(page, DS_ROOT, 'background-color')).toBe(LIGHT_BG);

  // Switch to Dark: --ds-bg must become exactly #191816.
  await control.click(); // Light → Dark
  await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);
  expect(await readVar(page, '--ds-bg')).toBe('#191816');
  expect(await readComputed(page, DS_ROOT, 'background-color')).toBe(DARK_BG);
});

// ─── AC 6 — control is a DS primitive and conforms in BOTH themes ─────────────
test('AC 6: ThemeSwitcher is a DS Button and its box-model resolves to DS tokens in both themes', async ({
  page,
}) => {
  await gotoClean(page);

  // Built from the DS primitive: data-slot="button" (the DS Button stamps it),
  // outline variant.
  const control = page.locator(SWITCHER);
  await expect(control).toHaveCount(1);
  await expect(control).toHaveAttribute('data-variant', 'outline');

  // Force LIGHT explicitly.
  await page.evaluate((k) => window.localStorage.setItem(k, 'light'), STORAGE_KEY);
  await page.reload();
  await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

  // Conformance (light): the outline control's border-color tracks --ds-border
  // and its background tracks --ds-bg — the REAL DS values, not literals.
  expect(await readComputed(page, SWITCHER, 'border-top-color')).toBe(LIGHT_BORDER);
  expect(await readComputed(page, SWITCHER, 'background-color')).toBe(LIGHT_BG);

  // Switch to Dark and re-assert against the DARK DS token values. The DS
  // Button carries `transition-all`, so border-color/background-color animate
  // over --ds-duration-mid (220ms) after the click. Reading getComputedStyle
  // synchronously would capture a mid-transition frame (a blend between the
  // light and dark token); poll until the computed box-model SETTLES on the
  // real DS dark values. We still assert the exact token values — the poll only
  // removes the animation race, it does not relax the conformance target.
  await page.locator(SWITCHER).click(); // Light → Dark
  await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);
  // Move the pointer off the control: after the click the cursor still hovers
  // the Button, so `hover:bg-accent` (--ds-accent-soft) would mask the resting
  // background. Park it at the top-left corner before reading the box-model.
  await page.mouse.move(0, 0);
  await expect
    .poll(() => readComputed(page, SWITCHER, 'border-top-color'))
    .toBe(DARK_BORDER);
  await expect
    .poll(() => readComputed(page, SWITCHER, 'background-color'))
    .toBe(DARK_BG);
});

// ─── expected_failure — model-upgrade sensor (red on main / known-weak path) ──
// This asserts a property the feature deliberately does NOT provide: writing
// data-theme onto <html>. Per AC 3 the implementation must NEVER do this, so
// this assertion is expected to FAIL (the page keeps <html> clean). It is the
// inverse of the AC-3 guard: should a future change start mirroring the theme
// onto <html> (the classic next-LLM "helpful" regression), this flips GREEN and
// flags the regression. Recorded as an expected_failure in the evidence file.
test('expected_failure: <html> carries data-theme (must stay RED — regression sensor)', async ({
  page,
}) => {
  // test.fail() — Playwright expects this body to throw. While the feature is
  // correct (<html> stays clean) the assertion below fails → Playwright reports
  // it as an EXPECTED failure (suite stays green). If a regression starts
  // mirroring data-theme onto <html>, the assertion passes → Playwright flags an
  // UNEXPECTED pass = the alarm. This is the model-upgrade adoption sensor.
  test.fail();
  await gotoClean(page);
  // Intentionally the WRONG expectation: we assert <html> has data-theme.
  // Current (correct) behavior keeps <html> clean, so this assertion fails —
  // exactly what we want it to do until/unless the behavior regresses.
  await expect(
    page.locator('html[data-theme]'),
    'EXPECTED FAILURE: <html> must NOT carry data-theme; a pass here is a regression',
  ).toHaveCount(1);
});
