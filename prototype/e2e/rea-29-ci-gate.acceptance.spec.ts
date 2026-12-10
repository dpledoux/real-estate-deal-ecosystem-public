/**
 * REA-29 acceptance tests: prototype e2e CI gate
 *
 * Verifies that .github/workflows/ci.yml contains a correctly-structured
 * `e2e-qa` job satisfying every acceptance criterion that can be asserted
 * structurally (ACs 1–5).  AC 6 (broken assertion blocks merge) is a
 * live-enforcement property that can only be proven via a real PR trial.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Read ci.yml once — normalize CRLF so indexOf/match work on Windows too.
const ciYml = readFileSync(join(__dirname, '../../.github/workflows/ci.yml'), 'utf8').replace(/\r\n/g, '\n');

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Extract the YAML block for a top-level job by its ID key.
 * Slices from "  <jobId>:\n" to the next "  <alpha>" sibling job or EOF.
 */
function getJobBlock(jobId: string): string {
  const marker = `\n  ${jobId}:\n`;
  const startIdx = ciYml.indexOf(marker);
  if (startIdx === -1) return '';
  const body = ciYml.slice(startIdx + 1); // skip leading \n
  // Next top-level job starts with exactly 2 spaces then a letter at line start.
  const nextJob = body.match(/\n {2}[a-zA-Z]/);
  return nextJob?.index != null ? body.slice(0, nextJob.index) : body;
}

const e2eQaBlock = getJobBlock('e2e-qa');

// ─── AC 1 — job exists with the exact display name ─────────────────────────
test('AC 1: e2e-qa job exists and is named "prototype (e2e · qa)"', () => {
  expect(e2eQaBlock, 'e2e-qa job block must be present in ci.yml').not.toBe('');
  expect(e2eQaBlock).toContain('name: prototype (e2e · qa)');
});

// ─── AC 1 (cont.) — runs playwright install + test:e2e ─────────────────────
test('AC 1: job runs npx playwright install --with-deps chromium', () => {
  expect(e2eQaBlock).toContain('npx playwright install --with-deps chromium');
});

test('AC 1: job runs npm run test:e2e', () => {
  expect(e2eQaBlock).toContain('npm run test:e2e');
});

// ─── AC 2 — only prototype e2e, not vitest or DS specs ─────────────────────
test('AC 2: e2e-qa job working-directory is prototype (not design-system)', () => {
  expect(e2eQaBlock).toContain('working-directory: prototype');
  expect(e2eQaBlock).not.toContain('working-directory: design-system');
});

test('AC 2: e2e-qa job does not invoke vitest / npm test', () => {
  // The job must not run "npm test" (vitest) — only "npm run test:e2e"
  // Simple check: no bare "npm test" or "npm run test " (with trailing space).
  const withoutE2e = e2eQaBlock.replace(/npm run test:e2e/g, '');
  expect(withoutE2e).not.toMatch(/npm(\s+run)?\s+test(?!:)/);
});

// ─── AC 3 — wired with needs including verify ───────────────────────────────
test('AC 3: e2e-qa job needs verify (runs only after typecheck/lint/test)', () => {
  // `needs` may be a scalar (needs: verify) or a list
  // (needs: [detect-changes, verify]); the invariant is that `verify` is among
  // them so e2e-qa runs only after it passes. The CI-minute-budget change added
  // `detect-changes` to the list (its `if:` reads needs.detect-changes.outputs),
  // which is why the old literal `needs: verify` substring no longer holds.
  expect(e2eQaBlock).toMatch(/needs:\s*(verify\b|\[[^\]]*\bverify\b[^\]]*\])/);
});

// ─── AC 4 — CI=true env var (triggers reuseExistingServer:false + retries:2) ─
test('AC 4: e2e-qa job sets CI: true environment variable', () => {
  expect(e2eQaBlock).toContain('CI: true');
});

// ─── AC 5 — design-system e2e job still present (didn't break it) ──────────
test('AC 5: existing design-system e2e job is unchanged', () => {
  expect(ciYml).toContain("name: design-system (e2e · conformance)");
  expect(ciYml).toContain('working-directory: design-system');
});

// ─── playwright.config cross-check — CI env correctly gates reuseExistingServer
test('playwright.config: CI env disables reuseExistingServer (AC 4 runtime path)', async () => {
  // When running under the CI job, process.env.CI='true' so reuseExistingServer
  // must evaluate to false.  We can only assert the formula here (not the live
  // value, which depends on the env), so we read the config source and confirm
  // the pattern.
  const configSrc = readFileSync(join(__dirname, '../playwright.config.ts'), 'utf8');
  expect(configSrc).toContain('reuseExistingServer: !process.env.CI');
  expect(configSrc).toContain("process.env.CI ? 2 : 0");
});
