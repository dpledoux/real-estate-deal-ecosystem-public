import { test, expect } from '@playwright/test';

test('Regression: Sponsor waterfall visible, DD stage intact', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(`PAGEERROR: ${err.message}`));

  // 1. Confirm sponsor still sees Capital Structure waterfall
  await page.goto('/deal/bridgewater-flats/underwriting');
  await page.waitForLoadState('networkidle');

  const capitalStructureCard = page.locator('h3').filter({ hasText: 'Capital Structure' });
  await expect(capitalStructureCard).toBeVisible({ timeout: 5000 });
  console.log('Sponsor: Capital Structure card visible = true');

  await page.screenshot({ path: 'test-results/regression-sponsor-waterfall.png', fullPage: false });

  // 2. Navigate to DD stage via direct URL
  await page.goto('/deal/bridgewater-flats/dd');
  await page.waitForLoadState('networkidle');

  await page.screenshot({ path: 'test-results/regression-dd-stage.png', fullPage: false });

  const pageContent = await page.content();
  // DD stage should have DocumentVault or BlockingItems content
  const hasDdContent =
    pageContent.includes('Document') ||
    pageContent.includes('Blocking') ||
    pageContent.includes('Task') ||
    pageContent.includes('Due Diligence');
  console.log('DD stage has content:', hasDdContent);
  expect(hasDdContent).toBe(true);

  // No new console errors
  console.log('Console errors:', consoleErrors);
  expect(consoleErrors.length).toBe(0);
});
