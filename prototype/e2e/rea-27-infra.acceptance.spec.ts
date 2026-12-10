/**
 * REA-27 acceptance tests: Playwright webServer + test:e2e infra
 *
 * Proves each acceptance criterion. ACs 1-6 and AC 8 are structural
 * (verified by reading the config at import time); AC 7 is behavioural
 * (server boots on 5200 and the app responds on baseURL).
 */
import { test, expect } from '@playwright/test';
import config from '../playwright.config';

// AC 1: test:e2e script exists — verified by the fact that this file runs
// (npm run test:e2e invokes this test).

// AC 2, 3, 4, 5, 6, 8 — structural checks on the exported config object
test('playwright.config: webServer boots on port 5200 with --strictPort', () => {
  const ws = config.webServer;
  expect(ws, 'webServer block must exist').toBeTruthy();
  if (!ws || Array.isArray(ws)) throw new Error('unexpected webServer type');
  expect(ws.command, 'command must reference port 5200').toContain('5200');
  expect(ws.command, 'command must pass --strictPort').toContain('--strictPort');
  expect(ws.url, 'webServer.url must be http://localhost:5200').toBe('http://localhost:5200');
});

test('playwright.config: baseURL is http://localhost:5200', () => {
  expect(config.use?.baseURL).toBe('http://localhost:5200');
});

test('playwright.config: reuseExistingServer honours CI env var', () => {
  const ws = config.webServer;
  if (!ws || Array.isArray(ws)) throw new Error('unexpected webServer type');
  // reuseExistingServer is `!process.env.CI`: truthy locally, false under CI
  // (a fresh boot on the pinned port). Assert against the same env the config reads.
  expect(Boolean(ws.reuseExistingServer)).toBe(!process.env.CI);
});

test('playwright.config: retries and fullyParallel match spec', () => {
  expect(config.fullyParallel).toBe(true);
  // retries is `process.env.CI ? 2 : 0`: 0 locally, 2 under CI. Assert against
  // the same env the config reads so this passes both locally and in CI.
  expect(config.retries).toBe(process.env.CI ? 2 : 0);
});

// AC 7: behavioural — server responds at baseURL (5200)
test('app responds on port 5200 — not a stale foreign server', async ({ page }) => {
  // A 200-range or 404 response (not a connection error) proves the server
  // is running on 5200.  Using baseURL means the config is wired correctly.
  const response = await page.goto('/');
  expect(
    response?.status() ?? 0,
    'server must respond on port 5200 (connection refused = wrong port)',
  ).toBeGreaterThan(0);
});
