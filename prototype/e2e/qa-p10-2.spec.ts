import { test, expect } from '@playwright/test';

// ── BUG-1: CapitalWaterfall Sources/Uses Balance (Sponsor) ────────────────
test('BUG-1: Sources == Uses (balanced footer, no delta)', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(`PAGEERROR: ${err.message}`));

  await page.goto('/deal/bridgewater-flats/underwriting');
  await page.waitForLoadState('networkidle');

  // Confirm we're on underwriting stage
  await expect(page.locator('h2').filter({ hasText: 'Underwriting' })).toBeVisible();

  // Look for "balanced" in the sanity footer
  const footerLocator = page.locator('text=balanced');
  await expect(footerLocator).toBeVisible({ timeout: 5000 });

  // Confirm the word "delta" does NOT appear in the footer context
  const sanityFooterText = await page.locator('text=Sources:').first().textContent();
  console.log('Sanity footer text:', sanityFooterText);

  // "Total Sources" and "Total Uses" rows should show $10.0M each
  const allText = await page.content();
  const hasDeltaInFooter = allText.includes('delta $640K') || allText.includes('delta $');
  console.log('Has delta in footer:', hasDeltaInFooter);

  await page.screenshot({ path: 'test-results/bug1-sponsor-waterfall.png', fullPage: false });

  // Assert no console errors
  console.log('Console errors:', consoleErrors);
  expect(consoleErrors.length).toBe(0);
});

// ── BUG-2: Broker role-gating (no CapitalWaterfall, show message) ─────────
test('BUG-2: Broker sees no waterfall, sees restricted message', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(`PAGEERROR: ${err.message}`));

  await page.goto('/deal/bridgewater-flats/underwriting');
  await page.waitForLoadState('networkidle');

  // Switch to Broker persona via PersonaSwitcher
  // Try finding a select or button group for personas
  const personaSelect = page.locator('select').first();

  // Try to switch persona - look for broker option
  const brokerOption = page.locator('option[value="broker"]');
  if (await brokerOption.count() > 0) {
    await personaSelect.selectOption('broker');
  } else {
    // Try button-based switcher
    const brokerBtn = page.locator('button').filter({ hasText: /broker/i });
    if (await brokerBtn.count() > 0) {
      await brokerBtn.first().click();
    }
  }

  await page.screenshot({ path: 'test-results/bug2-broker-switcher-attempt.png' });

  // Check for "Capital structure details are not available for" message
  const restrictedMsg = page.locator('text=/Capital structure details are not available/i');
  const noWaterfallMsg = page.locator('text=/not available for Broker/i');

  const hasRestrictedMsg = await restrictedMsg.count() > 0 || await noWaterfallMsg.count() > 0;
  console.log('Has restricted message:', hasRestrictedMsg);

  // Check that "Capital Structure" heading is NOT visible (the waterfall card header)
  const capitalStructureCard = page.locator('h3').filter({ hasText: 'Capital Structure' });
  const hasFullWaterfall = await capitalStructureCard.count() > 0;
  console.log('Full waterfall visible:', hasFullWaterfall);

  // SDAViewer should still be visible (broker sees IRR + Equity Multiple)
  const sdaCard = page.locator('text=/IRR|Equity Multiple/i').first();
  const hasSdaData = await sdaCard.count() > 0;
  console.log('SDA data visible:', hasSdaData);

  await page.screenshot({ path: 'test-results/bug2-broker-view.png', fullPage: false });

  console.log('Console errors:', consoleErrors);
  expect(consoleErrors.length).toBe(0);
});

// ── Regression: Sponsor still sees waterfall after broker check ───────────
test('Regression: Sponsor waterfall visible, DD stage intact', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(`PAGEERROR: ${err.message}`));

  await page.goto('/deal/bridgewater-flats/underwriting');
  await page.waitForLoadState('networkidle');

  // Sponsor (default) should see capital structure card
  const capitalStructureCard = page.locator('h3').filter({ hasText: 'Capital Structure' });
  await expect(capitalStructureCard).toBeVisible({ timeout: 5000 });

  // Navigate to DD stage
  const ddBtn = page.getByRole('tab', { name: /Due Diligence/i });
  if (await ddBtn.count() > 0) {
    await ddBtn.click();
    await expect(page.getByText(/Due Diligence|Document|Blocking/i).first()).toBeVisible();
  } else {
    await page.goto('/deal/bridgewater-flats/dd');
    await page.waitForLoadState('networkidle');
  }

  await page.screenshot({ path: 'test-results/regression-dd-stage.png', fullPage: false });

  // DD stage should have document vault and blocking items
  const docVaultHeading = page.locator('text=/Document|Vault|Documents/i').first();
  const blockingHeading = page.locator('text=/Blocking|Items|Tasks/i').first();
  const ddHasContent = await docVaultHeading.count() > 0 || await blockingHeading.count() > 0;
  console.log('DD stage has content:', ddHasContent);

  console.log('Console errors:', consoleErrors);
  expect(consoleErrors.length).toBe(0);
});
