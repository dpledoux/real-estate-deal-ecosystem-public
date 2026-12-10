/**
 * REA-56 browser-level DS conformance tests — DocumentPreview tokenized
 * fontWeight literals (fontWeight: 500 → var(--font-weight-medium)).
 *
 * These are BROWSER-LEVEL conformance tests. The companion jsdom test
 * (DocumentPreview.conformance.test.tsx) can only assert CSS-var REFERENCE
 * strings (e.g. fontWeight === 'var(--font-weight-medium)') because jsdom does
 * not run CSS. This spec closes the HARD DS gate by booting the real app in a
 * browser and asserting the RESOLVED computed value equals the design system's
 * REAL token value:
 *   --font-weight-medium = 500
 * A misconfigured or deleted token would FAIL here even though the jsdom
 * reference-string test still passes.
 *
 * Route: /deal/bridgewater-flats/dd renders DDStage. DocumentPreview occupies
 * the center pane — it shows an empty state until a document is selected from
 * the vault (left pane). Clicking "Phase I Environmental Site Assessment"
 * (category: phase-i-environmental, hasRisk: true, aiSummary defined) exercises
 * the fully-populated selected state including the danger-tone risk Badge.
 */
import { test, expect } from '@playwright/test';

const DD = '/deal/bridgewater-flats/dd';
const FIRST_DOC = 'Phase I Environmental Site Assessment';

test.describe('REA-56 DocumentPreview DS conformance', () => {
  test.beforeEach(async ({ page }) => {
    // Seed deterministic light theme BEFORE the app boots to avoid the
    // goto→evaluate→reload race that can detach frames under parallel workers.
    await page.addInitScript(() =>
      localStorage.setItem('rede:theme', 'light'),
    );
    await page.goto(DD);
    // Wait for the vault panel — proves DDStage (and DocumentPreview) have rendered.
    await page.locator('[aria-label="Documents"]').waitFor({ state: 'visible' });
  });

  test('DD page has no JS errors before document selection', async ({ page }) => {
    // Unresolved CSS variables and broken DS imports surface as runtime errors.
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(DD);
    await page.locator('[aria-label="Documents"]').waitFor({ state: 'visible' });
    expect(errors.filter((e) => !e.includes('ResizeObserver'))).toHaveLength(0);
  });

  test('data-ds-root is present so DS token vars resolve', async ({ page }) => {
    // Without data-ds-root the --ds-* persona/semantic CSS vars are not in scope,
    // causing Badge tones and token references to silently fall back.
    const root = page.locator('[data-ds-root]').first();
    await expect(root).toBeVisible();
  });

  test('empty-state title fontWeight resolves to real --font-weight-medium value (500)', async ({
    page,
  }) => {
    // emptyTitle uses fontWeight: 'var(--font-weight-medium)' — the fix landed in
    // REA-56 replacing the raw numeric `500`. The browser must resolve the var to
    // the REAL token value 500. If the token is missing the computed value would
    // be the browser default (400) — catching a broken or deleted token.
    const emptyTitle = page.getByText('Select a document to preview', { exact: true });
    await expect(emptyTitle).toBeVisible();
    const fontWeight = await emptyTitle.evaluate(
      (el) => getComputedStyle(el).fontWeight,
    );
    expect(fontWeight).toBe('500');
  });

  test('selecting a document renders a DS Card in DocumentPreview', async ({ page }) => {
    // DocumentPreview renders [data-slot="card"] only when document != null.
    // Before selection only the vault Card is in the DOM.
    await page.getByRole('button', { name: `Select document: ${FIRST_DOC}` }).click();
    // After selection: vault Card + preview Card → at least 2 DS Cards visible.
    const cards = page.locator('[data-slot="card"]');
    await expect(cards.nth(1)).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test('category chip is a real DS Badge (data-slot="badge")', async ({ page }) => {
    // Phase I ESA category renders Badge variant="outline" with text "Phase I ESA".
    // A real DS Badge carries data-slot="badge"; a hand-rolled <span> does not.
    await page.getByRole('button', { name: `Select document: ${FIRST_DOC}` }).click();
    await page.locator('[data-slot="card"]').nth(1).waitFor({ state: 'visible' });
    const categoryBadge = page
      .locator('[data-slot="badge"]')
      .filter({ hasText: 'Phase I ESA' });
    await expect(categoryBadge).toBeVisible();
  });

  test('risk Badge has data-tone="danger" for a hasRisk document', async ({ page }) => {
    // Phase I ESA has hasRisk=true → DocumentPreview renders Badge tone="danger".
    // data-tone="danger" is set ONLY by the DS Badge primitive — proving the tone
    // travels through the DS rather than a raw hex color literal.
    // Scope to aria-label to avoid ambiguity with other danger-tone badges on the
    // DD page (BlockingItems "6 open" / "Blocked" chips also use tone="danger").
    await page.getByRole('button', { name: `Select document: ${FIRST_DOC}` }).click();
    await page.locator('[data-slot="card"]').nth(1).waitFor({ state: 'visible' });
    const riskBadge = page.locator('[data-slot="badge"][data-tone="danger"][aria-label="Document has a flagged risk"]');
    await expect(riskBadge).toBeVisible();
    await expect(riskBadge).toContainText('Possible Issue');
  });

  test('doc title h2 fontWeight resolves to real --font-weight-semibold value (600)', async ({
    page,
  }) => {
    // docTitle (h2) uses fontWeight: 'var(--font-weight-semibold)' = 600.
    // Verifies the token scale is healthy in the selected-document state.
    // Scope to the preview card (nth(1)) to avoid matching an earlier h2 on the
    // DD page that carries a different font-weight.
    await page.getByRole('button', { name: `Select document: ${FIRST_DOC}` }).click();
    const previewCard = page.locator('[data-slot="card"]').nth(1);
    await previewCard.waitFor({ state: 'visible' });
    const docTitle = previewCard.getByRole('heading', { level: 2 }).first();
    await expect(docTitle).toBeVisible();
    const fontWeight = await docTitle.evaluate(
      (el) => getComputedStyle(el).fontWeight,
    );
    expect(fontWeight).toBe('600');
  });
});
