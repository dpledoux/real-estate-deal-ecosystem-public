import { test as base, expect, type ConsoleMessage } from '@playwright/test'

/**
 * Console-guard fixture — the project-wide browser-error gate.
 *
 * Every spec that imports `test`/`expect` from here automatically FAILS if the
 * page logs a `console.error` or throws an uncaught `pageerror` during the test.
 * This is the `failOnBrowserErrors: true` pattern: one seam, total coverage — so
 * no individual spec has to remember to assert `consoleErrors.length === 0`
 * (today only qa-p10-2 happens to, which is exactly how the landing-page crash
 * slipped through).
 *
 * Doctrine: liveness != correctness. A Vite dev server returns HTTP 200 with the
 * HTML shell even when the SPA crashes on mount client-side, so HTTP status proves
 * nothing. A captured pageerror / console.error is the real signal.
 */

// Known-benign noise we explicitly tolerate. Keep this list TIGHT and justified —
// every entry is a hole in the gate. Add only with a one-line reason.
const ALLOWLIST: RegExp[] = [
  // (nothing yet — add real, justified exceptions only)
]

function isAllowed(text: string): boolean {
  return ALLOWLIST.some((re) => re.test(text))
}

export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ page }, use, testInfo) => {
      const errors: string[] = []
      const onConsole = (msg: ConsoleMessage) => {
        if (msg.type() === 'error' && !isAllowed(msg.text())) {
          errors.push(`console.error: ${msg.text()}`)
        }
      }
      const onPageError = (err: Error) => {
        if (!isAllowed(err.message)) errors.push(`pageerror: ${err.message}`)
      }
      page.on('console', onConsole)
      page.on('pageerror', onPageError)

      await use()

      page.off('console', onConsole)
      page.off('pageerror', onPageError)

      // Only assert the gate if the test didn't already fail for its own reason,
      // so the test's real failure stays visible rather than being masked.
      if (testInfo.status === testInfo.expectedStatus) {
        expect(
          errors,
          `browser errors during "${testInfo.title}"`,
        ).toEqual([])
      }
    },
    { auto: true },
  ],
})

export { expect }
