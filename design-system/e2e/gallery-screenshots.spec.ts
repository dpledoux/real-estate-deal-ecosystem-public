import { expect, test, type Page } from '@playwright/test';

import {
  DS_ROUTE_BASE,
  DS_ROUTE_FOUNDATIONS,
  DS_ROUTE_FORMS_NAV,
  DS_ROUTE_SURFACES,
  DS_ROUTE_PATTERNS,
} from '../src/routes';

/**
 * REA-9 AC5 — capture dark + light screenshots of every gallery page across two
 * viewports. We DELIBERATELY use `page.screenshot({ path })` rather than
 * `toHaveScreenshot` so there are no brittle pixel-diff baselines: the spec is a
 * visual-evidence + smoke check (root present, no page/console errors), and so
 * it passes deterministically whenever the dev server boots.
 */

const DS_ROOT = '[data-ds-root]';

const PAGES = [
  { slug: 'overview', path: DS_ROUTE_BASE },
  { slug: 'foundations', path: DS_ROUTE_FOUNDATIONS },
  { slug: 'forms-and-nav', path: DS_ROUTE_FORMS_NAV },
  { slug: 'surfaces-feedback-data', path: DS_ROUTE_SURFACES },
  { slug: 'patterns', path: DS_ROUTE_PATTERNS },
] as const;

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const THEMES = ['light', 'dark'] as const;

/** Fail loudly on any console error or uncaught page error. */
function attachErrorGuards(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`${theme} · ${viewport.name}`, () => {
      for (const { slug, path } of PAGES) {
        test(`${slug}`, async ({ page }) => {
          const errors = attachErrorGuards(page);

          await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
          });

          await page.goto(path);
          await page.waitForSelector(`${DS_ROOT}[data-theme="light"]`);

          if (theme === 'dark') {
            await page
              .getByRole('button', { name: /switch to dark theme/i })
              .click();
            await page.waitForSelector(`${DS_ROOT}[data-theme="dark"]`);
          }

          // The isolated root must be present and themed.
          await expect(page.locator(`${DS_ROOT}[data-theme="${theme}"]`)).toHaveCount(
            1,
          );

          await page.screenshot({
            path: `e2e/screenshots/${slug}-${theme}-${viewport.name}.png`,
            fullPage: true,
          });

          expect(errors, errors.join('\n')).toHaveLength(0);
        });
      }
    });
  }
}
