import { defineConfig, devices } from '@playwright/test';

// Dedicated, pinned port for the prototype dev server. The default Vite port
// (5173) is frequently occupied by other dev servers on this machine; with the
// default config Playwright's `reuseExistingServer` would silently attach to a
// foreign app and the suite would test the wrong page. We pin a private port
// and pass `--strictPort` so Vite fails loudly rather than drifting upward.
// PORT/BASE_URL are env-overridable so a run can target an already-running
// dev server on a non-default port (e.g. when 5200 is occupied by a sibling
// worktree's server). CI leaves these unset → pinned 5200 + Playwright's own
// webServer. Locally, `PW_PORT=5252` retargets baseURL + skips webServer.
const PORT = Number(process.env.PW_PORT ?? 5200);
const BASE_URL = process.env.PW_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: BASE_URL,
    headless: true,
    timezoneId: 'UTC',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
