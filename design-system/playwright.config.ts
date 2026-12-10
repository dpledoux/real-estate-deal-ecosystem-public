import { defineConfig, devices } from '@playwright/test';

// Dedicated, pinned port for the gallery dev server. The default Vite port
// (5173) is frequently occupied by other dev servers on this machine; with the
// default config Playwright's `reuseExistingServer` would silently attach to a
// foreign app and the suite would test the wrong page. We pin a private port
// and pass `--strictPort` so Vite fails loudly rather than drifting upward.
const PORT = 5199;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: BASE_URL,
    headless: true,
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
