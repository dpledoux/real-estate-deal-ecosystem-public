import { test, expect } from '@playwright/test';

const CAPITAL_RAISE = '/deal/bridgewater-flats/capital-raise';
const DD = '/deal/bridgewater-flats/dd';
const UNDERWRITING = '/deal/bridgewater-flats/underwriting';

test.describe('P10.3 Capital Raise QA', () => {

  test('1. Page load heading and summary', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Capital Raise' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'LP Commitment Ledger' })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_01.png', fullPage: true });
  });

  test('2a. Sponsor ledger: 5 LP rows', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    const tbody = page.locator('table tbody');
    await expect(tbody.locator('tr')).toHaveCount(5);
    await expect(tbody.getByText('Sunrise Capital Partners')).toBeVisible();
    await expect(tbody.getByText('Chen Family Office')).toBeVisible();
    await expect(tbody.getByText('Harrington Ventures LLC')).toBeVisible();
    await expect(tbody.getByText('Patel & Mehta Investments')).toBeVisible();
    await expect(tbody.getByText('Ridgemont Capital LLC')).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_02a.png', fullPage: true });
  });

  test('2b. Sponsor capital calls: 2 rows', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Capital Calls")');
    const tbody = page.locator('table tbody');
    await expect(tbody).toBeVisible();
    await expect(tbody.locator('tr')).toHaveCount(2);
    await expect(tbody.getByText('#1')).toBeVisible();
    await expect(tbody.getByText('#2')).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_02b.png', fullPage: true });
  });

  test('2c. Sponsor offering docs: 4 documents', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Offering Documents")');
    await expect(page.getByText(/Private Placement Memorandum/)).toBeVisible();
    await expect(page.getByText(/Subscription Agreement/)).toBeVisible();
    await expect(page.getByText(/Wire Instructions/)).toBeVisible();
    await expect(page.getByText(/Investor Accreditation Form/)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_02c.png', fullPage: true });
  });

  test('3a. LP Sunrise ledger: 1 row only', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("LP Investor")');
    const lpSelect = page.locator('select');
    await expect(lpSelect).toBeVisible();
    await expect(lpSelect).toHaveValue('550e8400-e29b-41d4-a716-446655440010');
    const tbody = page.locator('table tbody');
    await expect(tbody.locator('tr')).toHaveCount(1);
    await expect(tbody.getByText('Sunrise Capital Partners')).toBeVisible();
    await expect(tbody.getByText('Chen Family Office')).not.toBeVisible();
    await expect(tbody.getByText('Harrington Ventures LLC')).not.toBeVisible();
    await expect(tbody.getByText('Ridgemont Capital LLC')).not.toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_03a.png', fullPage: true });
  });

  test('3b. LP Sunrise calls: 2 rows Pay Now visible', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("LP Investor")');
    await expect(page.locator('select')).toBeVisible();
    await page.click('button:has-text("Capital Calls")');
    const tbody = page.locator('table tbody');
    await expect(tbody).toBeVisible();
    await expect(tbody.locator('tr')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Pay Now' })).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_03b.png', fullPage: true });
  });

  test('4. Regression DD route renders', async ({ page }) => {
    await page.goto(DD, { waitUntil: 'networkidle' });
    const bodyText = await page.locator('body').textContent();
    expect(bodyText.trim().length).toBeGreaterThan(200);
    await expect(page.getByText(/Due Diligence|Bridgewater Flats|Blocking Items/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_04.png', fullPage: true });
  });

  test('5. Regression underwriting route renders', async ({ page }) => {
    await page.goto(UNDERWRITING, { waitUntil: 'networkidle' });
    const bodyText = await page.locator('body').textContent();
    expect(bodyText.trim().length).toBeGreaterThan(200);
    await expect(page.getByText(/Underwriting|SDA|IRR|Waterfall/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_05.png', fullPage: true });
  });

  test('6. Broker no-access state', async ({ page }) => {
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Broker")');
    await expect(page.getByText('Capital Raise Not Available')).toBeVisible();
    await expect(page.getByText(/only available to Sponsors and LP Investors/)).toBeVisible();
    await page.screenshot({ path: 'test-results/qa_p103_06.png', fullPage: true });
  });

  test('7. Console audit: no JS runtime errors', async ({ page }) => {
    const errors = [];
    const styleWarn = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
      if (msg.type() === 'warning') styleWarn.push(msg.text().substring(0,80));
    });
    page.on('pageerror', err => errors.push('PAGE_ERROR: ' + err.message));
    await page.goto(CAPITAL_RAISE, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Capital Calls")');
    await expect(page.locator('table tbody')).toBeVisible();
    await page.click('button:has-text("Offering Documents")');
    await expect(page.getByText(/Private Placement Memorandum/)).toBeVisible();
    await page.click('button:has-text("LP Investor")');
    await expect(page.locator('select')).toBeVisible();
    await page.click('button:has-text("Capital Calls")');
    await expect(page.locator('table tbody')).toBeVisible();
    console.log('RUNTIME_ERRORS:' + JSON.stringify(errors));
    console.log('STYLE_WARN_COUNT:' + styleWarn.length);
    console.log('STYLE_WARN_SAMPLE:' + (styleWarn[0] || 'none'));
    expect(errors, 'Runtime errors: ' + JSON.stringify(errors)).toHaveLength(0);
  });

});
