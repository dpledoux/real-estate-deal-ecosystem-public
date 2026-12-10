import { test, expect } from '@playwright/test';

const CLOSING = '/deal/bridgewater-flats/closing';
const DD = '/deal/bridgewater-flats/dd';
const UNDERWRITING = '/deal/bridgewater-flats/underwriting';
const CAPITAL_RAISE = '/deal/bridgewater-flats/capital-raise';

async function switchPersona(page, label) {
  await page.click('button:has-text("' + label + '")');
}

test.describe('P10.4 Closing Stage QA', () => {
  test('GP-1: Page loads, Closing header, day subtitle, zero console errors', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'test-results/qa_p104_gp1.png', fullPage: true });
    await expect(page.locator('h2').filter({ hasText: /Closing/i })).toBeVisible();
    await expect(page.locator('p').filter({ hasText: /closing/i }).first()).toBeVisible();
    expect(errors, 'Console errors: ' + errors.join(', ')).toHaveLength(0);
  });

  test('GP-2: Summary strip - Days Checklist Lender Conditions Title Status', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await expect(page.getByText(/days to close/i)).toBeVisible();
    await expect(page.getByText(/checklist progress/i)).toBeVisible();
    await expect(page.getByText(/lender conditions/i).first()).toBeVisible();
    await expect(page.getByText(/title status/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp2.png', fullPage: true });
  });
  test('GP-3a: Checklist - 12 items, progress bar, items 1 and 12', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await expect(page.locator('h3').filter({ hasText: /closing checklist/i })).toBeVisible();
    await expect(page.getByText('/ 12 complete')).toBeVisible();
    await expect(page.locator('[role="progressbar"]').first()).toBeVisible();
    await expect(page.getByText('#1').first()).toBeVisible();
    await expect(page.getByText('#12').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp3a.png', fullPage: true });
  });

  test('GP-3b: Checklist row expands - notes visible', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await page.locator('[role="button"]').first().click();
    await expect(page.getByText(/DocuSign/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp3b.png' });
  });

  test('GP-4: Lender Conditions - 8 conditions, blocking banner', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await expect(page.locator('h3').filter({ hasText: /lender conditions/i })).toBeVisible();
    await expect(page.getByText(/closing cannot proceed until all lender conditions are satisfied/i).first()).toBeVisible();
    await expect(page.getByText('/ 8 satisfied')).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp4.png', fullPage: true });
  });
  test('GP-5a: Title Status - Exceptions Pending, Oct 18 2025, 1 unresolved of 3', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await expect(page.locator('h3').filter({ hasText: /title status/i })).toBeVisible();
    await expect(page.getByText(/exceptions pending/i).first()).toBeVisible();
    await expect(page.getByText(/october 18, 2025/i)).toBeVisible();
    await expect(page.getByText(/1 unresolved of 3/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp5a.png', fullPage: true });
  });

  test('GP-5b: Recording Tracker - 6 milestones, target date', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await expect(page.locator('h3').filter({ hasText: /recording tracker/i })).toBeVisible();
    await expect(page.getByText('/ 6 milestones')).toBeVisible();
    await expect(page.getByText(/deed prepared/i).first()).toBeVisible();
    await expect(page.getByText(/deed signed at closing/i)).toBeVisible();
    await expect(page.getByText(/recording completed/i)).toBeVisible();
    await expect(page.getByText(/target recording/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_gp5b.png', fullPage: true });
  });

  test('GP-6: Blocking banners - at least 2 alert banners', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    const count = await page.locator('[role="alert"]').count();
    expect(count, 'Expected >=2 blocking banners').toBeGreaterThanOrEqual(2);
    await page.screenshot({ path: 'test-results/qa_p104_gp6.png' });
  });
  test('ATT-1: Attorney - 12 items, Schedule B, lender+recording, no errors', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Attorney');
    await expect(page.getByText('/ 12 complete')).toBeVisible();
    await expect(page.getByText(/schedule b exceptions/i)).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /lender conditions/i })).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /recording tracker/i })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_att1.png', fullPage: true });
    expect(errors, 'Console errors on attorney: ' + errors.join(', ')).toHaveLength(0);
  });

  test('ATT-2: Attorney - update buttons in expanded checklist row', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Attorney');
    await page.locator('[role="button"]').first().click();
    await expect(page.getByText(/Update:/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_att2.png' });
  });
  test('TTL-1: Title - 4 items, lender hidden indicator, Schedule B, recording+update, no errors', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Title');
    await expect(page.getByText('/ 5 complete')).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /lender conditions/i })).not.toBeVisible();
    await expect(page.getByText(/lender conditions are not visible for your role/i)).toBeVisible();
    await expect(page.getByText(/schedule b exceptions/i)).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /recording tracker/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /pending/i }).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_ttl1.png', fullPage: true });
    expect(errors, 'Console errors on title: ' + errors.join(', ')).toHaveLength(0);
  });

  test('LND-1: Lender - 4 items, 8 conditions, title summary, recording hidden, no errors', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Lender');
    await expect(page.getByText('/ 4 complete')).toBeVisible();
    await expect(page.getByText('/ 8 satisfied')).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /title status/i })).toBeVisible();
    await expect(page.getByText(/recording information is not visible for your role/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_lnd1.png', fullPage: true });
    expect(errors, 'Console errors on lender: ' + errors.join(', ')).toHaveLength(0);
  });

  test('LND-2: Lender - condition rows have update buttons', async ({ page }) => {
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Lender');
    await page.locator('[role="button"]').first().click();
    await expect(page.getByText(/Update:/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_lnd2.png' });
  });
  test('BRK-1: Broker - 1 item, lender+title+recording hidden indicators, no errors', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CLOSING, { waitUntil: 'networkidle' });
    await switchPersona(page, 'Broker');
    await expect(page.getByText('/ 1 complete')).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /lender conditions/i })).not.toBeVisible();
    await expect(page.getByText(/lender conditions are not visible for your role/i)).toBeVisible();
    await expect(page.getByText(/title information is not visible for your role/i)).toBeVisible();
    await expect(page.getByText(/recording information is not visible for your role/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_brk1.png', fullPage: true });
    expect(errors, 'Console errors on broker: ' + errors.join(', ')).toHaveLength(0);
  });

  test('REG-1: DD stage - DocumentVault and BlockingItems render', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(DD, { waitUntil: 'networkidle' });
    await expect(page.getByText('Documents', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Blocking Items', { exact: true })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_reg1.png', fullPage: true });
    expect(errors, 'DD errors: ' + errors.join(', ')).toHaveLength(0);
  });

  test('REG-2: Underwriting - SDA and Capital Waterfall render', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(UNDERWRITING, { waitUntil: 'networkidle' });
    await expect(page.locator('h3').filter({ hasText: /Syndicated Deal Analyzer/i })).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: /Capital Structure/i })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_reg2.png', fullPage: true });
    expect(errors, 'Underwriting errors: ' + errors.join(', ')).toHaveLength(0);
  });

  test('REG-3: Capital Raise - LP Ledger and Capital Calls render', async ({ page }) => {
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await expect(page.getByRole('tab', { name: 'LP Commitment Ledger' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Capital Calls' })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p104_reg3.png', fullPage: true });
    expect(errors, 'Capital Raise errors: ' + errors.join(', ')).toHaveLength(0);
  });

});
