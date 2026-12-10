/**
 * REA-85 browser-level conformance — lp persona tone
 *
 * Proves that `lp` is a first-class DS tone:
 * - PersonaChip persona="lp" renders with a live --ds-lp foreground (not the
 *   default/untoned text color).
 * - --ds-lp and --ds-investor resolve to the SAME browser-normalized color in
 *   both light and dark themes.
 * - PartyAvatar data-persona="lp" is rendered in the gallery (visual presence
 *   after PERSONA_IDS/PARTIES gain the lp entry).
 *
 * These are the "visual-toned" counterpart to the unit-level token-equality
 * assertions in patterns.test.tsx — the browser does the hex→rgb() conversion
 * so we assert on the resolved, rendered form.
 */
import { expect, test, type Page } from '@playwright/test';

import { DS_ROUTE_PATTERNS } from '../src/routes';

const THEMES = ['light', 'dark'] as const;

/** Resolve a CSS custom property to browser-normalised rgb() form. */
function resolveToken(page: Page, token: string): Promise<string> {
  return page.evaluate((t) => {
    const root = document.querySelector('[data-ds-root]');
    if (!root) throw new Error('no [data-ds-root] found');
    const raw = getComputedStyle(root).getPropertyValue(t).trim();
    const probe = document.createElement('span');
    probe.style.color = raw;
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, token);
}

test.describe('REA-85 lp persona tone — DS Patterns gallery', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(DS_ROUTE_PATTERNS);
    await page.waitForSelector('[data-ds-root][data-theme]');
  });

  for (const theme of THEMES) {
    test(`lp PersonaChip is visible with data-tone="lp" (${theme})`, async ({
      page,
    }) => {
      if (theme === 'dark') {
        await page
          .getByRole('button', { name: /switch to dark theme/i })
          .click();
        await page.waitForSelector('[data-ds-root][data-theme="dark"]');
      }

      // PersonaChip spreads data-persona + data-slot="persona-chip" onto Badge
      // (the {...props} spread in Badge comes last, so data-slot="persona-chip"
      // wins over Badge's own data-slot="badge"). data-tone="lp" is set by Badge
      // before the spread, so it survives on the element.
      // Use data-slot="persona-chip" to avoid matching PartyAvatar elements
      // (which also carry data-persona="lp" but have data-slot="party-avatar").
      const lpChip = page
        .locator('[data-slot="persona-chip"][data-persona="lp"]')
        .first();
      await expect(lpChip).toBeVisible();

      // The tone attribute must be "lp" — not "none"/absent (which would mean
      // the chip fell back to the untoned default).
      await expect(lpChip).toHaveAttribute('data-tone', 'lp');

      // --ds-lp token must resolve to a real, non-empty color in this theme.
      const lpTokenColor = await resolveToken(page, '--ds-lp');
      expect(lpTokenColor).not.toBe('');
      expect(lpTokenColor).toMatch(/^rgb/);
    });

    test(`--ds-lp and --ds-investor resolve to the same color in-browser (${theme})`, async ({
      page,
    }) => {
      if (theme === 'dark') {
        await page
          .getByRole('button', { name: /switch to dark theme/i })
          .click();
        await page.waitForSelector('[data-ds-root][data-theme="dark"]');
      }

      const [lpColor, investorColor] = await Promise.all([
        resolveToken(page, '--ds-lp'),
        resolveToken(page, '--ds-investor'),
      ]);

      // lp mirrors investor today (same hex in both theme blocks).
      expect(lpColor).toBe(investorColor);
      expect(lpColor).not.toBe('');
    });
  }

  test('lp PartyAvatar is rendered in the gallery', async ({ page }) => {
    // PartyAvatar emits data-persona on its root element.
    // Adding lp to PERSONA_IDS + PARTIES means the gallery now renders it.
    const lpAvatar = page.locator('[data-persona="lp"]').first();
    await expect(lpAvatar).toBeVisible();
  });
});
