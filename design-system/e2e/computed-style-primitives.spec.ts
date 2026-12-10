import { expect, test, type Page } from '@playwright/test';

import { DS_ROUTE_SURFACES } from '../src/routes';

const DS_ROOT = '[data-ds-root]';
const ELEVATED_CARD = '[data-testid="elevated-card"]';
const DEFAULT_CARD = '[data-testid="default-card"]';
const FEATURED_BADGE = '[data-testid="featured-badge"]';

const THEMES = ['light', 'dark'] as const;

/**
 * Read a single computed-style property from the first element matching
 * `selector`, evaluated in the live page context. Throws if the element is not
 * found so a missing target fails loudly rather than asserting against
 * `undefined`. Returns the raw string value (e.g. a `box-shadow` or `color`)
 * so callers can assert on the resolved, browser-normalized form.
 */
function readComputed(
  page: Page,
  selector: string,
  prop: string,
): Promise<string> {
  return page.evaluate(
    ({ sel, name }) => {
      const el = document.querySelector(sel);
      if (el === null) throw new Error(`no element for selector: ${sel}`);
      // Index access covers camelCase props; getPropertyValue covers kebab-case.
      const style = getComputedStyle(el);
      const camel = style[name as keyof CSSStyleDeclaration];
      const value =
        typeof camel === 'string' && camel.length > 0
          ? camel
          : style.getPropertyValue(name);
      return value;
    },
    { sel: selector, name: prop },
  );
}

test.describe('computed-style primitives — DS surfaces & tones', () => {
  test('C1 — elevated surface box-shadow is a real, painted shadow', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_SURFACES);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // The elevated Card carries `shadow-[var(--ds-shadow-2)]`. If that utility
    // is dead (the REA-7/REA-13 "dead CSS utility" failure mode), the computed
    // box-shadow collapses to `none`. Assert a genuine shadow is painted.
    const boxShadow = await readComputed(page, ELEVATED_CARD, 'box-shadow');

    expect(boxShadow).not.toBe('none');
    expect(boxShadow.trim()).not.toBe('');
    // A real shadow carries a color stop. Browsers serialize the color as
    // rgb()/rgba(); a token that resolved to nothing would not.
    expect(boxShadow).toMatch(/rgba?\(/);
  });

  test('C2 — toned Badge foreground resolves to the --ds-info token', async ({
    page,
  }) => {
    await page.goto(DS_ROUTE_SURFACES);
    await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

    // Resolve `--ds-info` (and the `--ds-text` fallback) to the browser's
    // normalized rgb() form using a throwaway element. This avoids any color
    // library: the browser does the hex → rgb() conversion for us.
    const { infoColor, textColor } = await page.evaluate(() => {
      const root = document.querySelector('[data-ds-root]');
      if (root === null) throw new Error('no [data-ds-root] element');
      const rootStyle = getComputedStyle(root);

      const normalize = (token: string): string => {
        const el = document.createElement('span');
        el.style.color = token;
        document.body.appendChild(el);
        const resolved = getComputedStyle(el).color;
        el.remove();
        return resolved;
      };

      return {
        infoColor: normalize(rootStyle.getPropertyValue('--ds-info').trim()),
        textColor: normalize(rootStyle.getPropertyValue('--ds-text').trim()),
      };
    });

    const badgeColor = await readComputed(page, FEATURED_BADGE, 'color');

    // The `info` tone sets `text-[var(--ds-info)]`. A live utility resolves the
    // badge foreground to the same rgb() as the token.
    expect(badgeColor).toBe(infoColor);
    // And it must NOT be the default text color — proving the toned utility is
    // live, not silently falling back to `--ds-text`.
    expect(badgeColor).not.toBe(textColor);
  });

  // C3 (REA-23) — In BOTH themes the elevated card must read as lifted: its
  // computed box-shadow differs from the default card and is a real shadow.
  // Height/content are identical, so a difference proves elevation, not layout.
  for (const theme of THEMES) {
    test(`C3 — elevated card box-shadow differs from default (${theme})`, async ({
      page,
    }) => {
      await page.goto(DS_ROUTE_SURFACES);
      await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

      if (theme === 'dark') {
        await page
          .getByRole('button', { name: /switch to dark theme/i })
          .click();
        await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);
      }

      const elevatedShadow = await readComputed(
        page,
        ELEVATED_CARD,
        'box-shadow',
      );
      const defaultShadow = await readComputed(
        page,
        DEFAULT_CARD,
        'box-shadow',
      );

      // Elevated must paint a genuine shadow…
      expect(elevatedShadow).not.toBe('none');
      expect(elevatedShadow.trim()).not.toBe('');
      // …and it must be visibly distinct from the default card's resting one.
      expect(elevatedShadow).not.toBe(defaultShadow);
    });
  }
});
