import { test, expect } from '../_fixtures/console-guard'
import { smokeRoutePaths } from '../../src/routes.manifest'

/**
 * Route smoke — the floor (Regression-Spine Pillar 1 / falsification-spike P0.5).
 *
 * Every route mounts real content with zero browser errors. The error half is
 * enforced automatically by the console-guard fixture; here we additionally prove
 * the app actually rendered (not a blank #root behind an HTTP 200) and that no
 * error-boundary fallback surfaced.
 *
 * This is the test that would have caught the trigger bugs — the DS-swap landing
 * crash, REA-41 dual-React, and the REA-9 dangling-import break — all of which
 * leave `/` mounted-but-broken while the server still answers 200.
 *
 * Pillar 1: the route list is DATA-DRIVEN — enumerated from the shared pure-data
 * route manifest (src/routes.manifest.ts). A new route is covered by construction:
 * add it to the manifest once and a smoke case appears here automatically. The
 * src/router.routes.test.ts guard asserts the LIVE router tree equals that same
 * manifest, so this list cannot silently drift from src/router.tsx.
 */
const ROUTES: string[] = smokeRoutePaths()

for (const path of ROUTES) {
  test(`route mounts without errors: ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' })

    // The app actually mounted content — not a blank #root shell behind a 200.
    const root = page.locator('#root')
    await expect(root, `#root missing at ${path}`).toHaveCount(1)
    const text = (await root.innerText()).trim()
    expect(
      text.length,
      `#root rendered no text at ${path} (blank-page / mount crash)`,
    ).toBeGreaterThan(0)

    // No router / error-boundary fallback surfaced.
    await expect(
      page.getByText(/something went wrong|error boundary|failed to render/i),
      `error-boundary fallback visible at ${path}`,
    ).toHaveCount(0)

    // (Zero console.error / pageerror is enforced by the console-guard fixture.)
  })
}
