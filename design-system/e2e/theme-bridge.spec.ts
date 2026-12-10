import { expect, test, type Page } from '@playwright/test';

const DS_ROOT = '[data-ds-root]';

/**
 * Read a CSS custom property from the live [data-ds-root] node via
 * getComputedStyle in the page context. Returns the trimmed string so
 * comparisons are var-to-var (and format-agnostic where it matters).
 */
function readVar(page: Page, prop: string): Promise<string> {
  return page.evaluate((name) => {
    const root = document.querySelector('[data-ds-root]');
    if (root === null) throw new Error('no [data-ds-root] on page');
    return getComputedStyle(root).getPropertyValue(name).trim();
  }, prop);
}

test.describe('theme bridge — light', () => {
  test('T1 — shadcn bridge vars resolve from DS tokens in light theme', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // --primary bridges from --ds-accent; both must compute to the same value.
    const primary = await readVar(page, '--primary');
    const dsAccent = await readVar(page, '--ds-accent');
    expect(primary).not.toBe('');
    expect(primary).toBe(dsAccent);

    // --background bridges from --ds-bg.
    const background = await readVar(page, '--background');
    const dsBg = await readVar(page, '--ds-bg');
    expect(background).not.toBe('');
    expect(background).toBe(dsBg);

    // --border bridges from --ds-border.
    const border = await readVar(page, '--border');
    const dsBorder = await readVar(page, '--ds-border');
    expect(border).not.toBe('');
    expect(border).toBe(dsBorder);
  });
});

test.describe('theme bridge — dark', () => {
  test('T2 — shadcn bridge re-resolves when the theme flips to dark', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Probe a genuinely theme-VARIANT bridged var for the "value re-resolves"
    // proof. --primary bridges from --ds-accent, which REA-11 deliberately set
    // to the same terracotta in both themes (WCAG AA on both surfaces), so it is
    // theme-invariant and cannot witness a flip. --background ← --ds-bg differs
    // (#f5f0e6 light vs #191816 dark), so it does.
    const lightBackground = await readVar(page, '--background');

    // Toggle to dark via the gallery's theme button.
    await page.getByRole('button', { name: /switch to dark theme/i }).click();
    await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);

    // Bridge still holds in dark theme: --primary tracks --ds-accent.
    const darkPrimary = await readVar(page, '--primary');
    const darkAccent = await readVar(page, '--ds-accent');
    expect(darkPrimary).not.toBe('');
    expect(darkPrimary).toBe(darkAccent);

    // And the bridge re-resolves on flip: --background tracks --ds-bg, which
    // genuinely changes between themes.
    const darkBackground = await readVar(page, '--background');
    const darkBg = await readVar(page, '--ds-bg');
    expect(darkBackground).not.toBe('');
    expect(darkBackground).toBe(darkBg);
    expect(darkBackground).not.toBe(lightBackground);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('T3 — duration tokens collapse to 0ms under prefers-reduced-motion', async ({
    page,
  }) => {
    // Belt-and-suspenders: assert directly so a non-propagating fixture surfaces
    // as a clear failure rather than a silent false-negative on the durations.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForSelector(DS_ROOT);
    expect(
      await page.evaluate(
        () =>
          window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      ),
    ).toBe(true);

    expect(await readVar(page, '--ds-duration-fast')).toBe('0ms');
    expect(await readVar(page, '--ds-duration-mid')).toBe('0ms');
    expect(await readVar(page, '--ds-duration-slow')).toBe('0ms');
  });
});

test.describe('motion defaults', () => {
  test('T4 — duration tokens use their default values without reduced motion', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForSelector(DS_ROOT);

    expect(await readVar(page, '--ds-duration-fast')).toBe('150ms');
    expect(await readVar(page, '--ds-duration-mid')).toBe('220ms');
    expect(await readVar(page, '--ds-duration-slow')).toBe('320ms');
  });
});
