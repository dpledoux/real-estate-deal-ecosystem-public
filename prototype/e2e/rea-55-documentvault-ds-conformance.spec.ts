/**
 * REA-55 browser-level conformance tests — DocumentVault + DocumentPreview
 * font-weight literals tokenized to DS vars (--font-weight-normal/medium).
 *
 * These prove the rendered DD surface uses the correct computed font-weights
 * (browser resolves CSS vars to their numeric values) and that the DS
 * primitives (Card, Badge, Button) remain intact after the tokenization pass.
 *
 * DOM structure (relevant):
 *   <button data-slot="button" aria-label="Select document: <title>">
 *     <span>📄</span>               ← docIcon (span[0], skip)
 *     <div>                          ← docMeta
 *       <span style={docTitle}>...</span>   ← title (span[1] inside button, or div>span[0])
 *       <span style={docSubMeta}>...</span>
 *     </div>
 *   </button>
 *
 *   Empty state (no doc selected):
 *     <div><div>
 *       <div aria-hidden>📋</div>
 *       <p style={emptyTitle}>Select a document to preview</p>
 *     </div></div>
 *
 * The sponsor persona is used because sponsors have full DD access.
 */
import { test, expect } from '@playwright/test';

test.describe('REA-55 DocumentVault DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/deal/bridgewater-flats/dd');
    await page.evaluate(() => localStorage.setItem('rede:theme', 'light'));
    await page.reload();
    // Wait for the vault card to be present before any assertion.
    await page.locator('[data-slot="card"][aria-label="Documents"]').waitFor({ state: 'visible' });
  });

  test('DD page loads with no console errors after font-weight tokenization', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/deal/bridgewater-flats/dd');
    await page.locator('[data-slot="card"][aria-label="Documents"]').waitFor({ state: 'visible' });
    const dsErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('404') && !e.includes('net::ERR'),
    );
    expect(dsErrors).toEqual([]);
  });

  test('unselected doc-row title renders at font-weight 400 (--font-weight-normal resolved)', async ({ page }) => {
    // The doc-row title is the SECOND span inside the button (first is the icon emoji).
    // Before REA-55: fontWeight:'400' literal. After: var(--font-weight-normal) → 400.
    const firstRow = page.locator('[data-slot="button"][aria-label^="Select document"]').first();
    await expect(firstRow).toBeVisible();

    // Title span is inside the docMeta div — it's the first span child of that div.
    const titleSpan = firstRow.locator('div > span').first();
    const computedWeight = await titleSpan.evaluate(
      (el) => window.getComputedStyle(el).fontWeight,
    );
    // Browser resolves --font-weight-normal:400 to "400".
    expect(computedWeight).toBe('400');
  });

  test('selected doc-row title renders at font-weight 500 (--font-weight-medium resolved)', async ({ page }) => {
    // Click the first doc row; the title style flips to var(--font-weight-medium) → 500.
    const firstRow = page.locator('[data-slot="button"][aria-label^="Select document"]').first();
    await expect(firstRow).toBeVisible();

    const titleText = (await firstRow.getAttribute('aria-label') ?? '').replace(/^Select document:\s*/, '');
    await firstRow.click();

    // Wait for a second Card to appear (the preview pane renders a Card when a doc is selected).
    await page.locator('[data-slot="card"]').nth(1).waitFor({ state: 'visible' });

    const selectedRow = page.locator(`[data-slot="button"][aria-label="Select document: ${titleText}"]`);
    const titleSpan = selectedRow.locator('div > span').first();
    const computedWeight = await titleSpan.evaluate(
      (el) => window.getComputedStyle(el).fontWeight,
    );
    // Browser resolves --font-weight-medium:500 to "500".
    expect(computedWeight).toBe('500');
  });

  test('DocumentVault DS primitives intact — Card, Badge, Button all present', async ({ page }) => {
    // Ensures the tokenization pass did not inadvertently remove DS primitives.
    await expect(page.locator('[data-slot="card"][aria-label="Documents"]')).toBeVisible();
    await expect(page.locator('[data-slot="badge"]').first()).toBeVisible();
    await expect(page.locator('[data-slot="button"][aria-label^="Select document"]').first()).toBeVisible();
  });

  test('DocumentPreview empty-state title renders at font-weight 500 before any selection', async ({ page }) => {
    // Before a document is selected, DocumentPreview shows its empty state.
    // The title <p> had fontWeight:500 literal → now var(--font-weight-medium) → 500.
    // Locate the <p> by its text content (no aria-label on the wrapper div).
    const emptyTitle = page.locator('p').filter({ hasText: /Select a document to preview/i }).first();
    await expect(emptyTitle).toBeVisible();

    const computedWeight = await emptyTitle.evaluate(
      (el) => window.getComputedStyle(el).fontWeight,
    );
    // Browser resolves --font-weight-medium:500 to "500".
    expect(computedWeight).toBe('500');
  });
});
