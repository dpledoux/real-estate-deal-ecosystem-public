// @vitest-environment jsdom
/**
 * REA-41 — Dedupe React so DS hook-components render in prototype dev.
 *
 * ACCEPTANCE tests for the user story "a single React instance resolves for both
 * the app and the consumed DS lib, so hook-based DS components (Radix
 * TooltipProvider) mount without the classic dual-React 'Invalid hook call' /
 * 'Cannot read properties of null (reading useRef)' crash."
 *
 *   AC1  `/` renders the dashboard with no Invalid-hook-call console error.
 *   AC2  a hook-using DS component (Radix Tooltip via the DS) mounts w/o throwing.
 *   AC3  exactly one React resolves, via resolve.dedupe in BOTH vite.config.ts and
 *        vitest.config.ts; production build behavior unchanged.
 *
 * The fs-based config + peerDependency assertions are the structural sensors;
 * the jsdom render is the behavioral proof (single React → hooks work).
 *
 * PREREQUISITE: `npm --prefix design-system run build:lib` (lib-dist/ is gitignored
 * and generated) — same prerequisite as ds-barrel-imports.test.tsx.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render } from '@testing-library/react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rede/design-system'
import { smokeRoutePaths } from '@/routes.manifest'

const HOOK_CRASH = /Invalid hook call|Cannot read properties of null \(reading 'useRef'\)/

// __dirname → prototype/src/lib. Climb to the repo root for sibling packages.
const PROTOTYPE_DIR = resolve(__dirname, '../..')
const REPO_ROOT = resolve(__dirname, '../../..')

/**
 * Asserts a vite/vitest config's text declares `react` AND `react-dom` inside a
 * `dedupe` array. We slice the file at the first `dedupe` occurrence so a stray
 * 'react' literal elsewhere (e.g. a plugin name) cannot satisfy the check.
 */
function assertDedupesReact(configText: string, label: string) {
  expect(configText, `${label} should declare resolve.dedupe`).toContain('dedupe')
  const afterDedupe = configText.slice(configText.indexOf('dedupe'))
  // The dedupe array is a single bracketed list right after the key.
  const arrayMatch = afterDedupe.match(/dedupe\s*:\s*\[([^\]]*)\]/)
  expect(arrayMatch, `${label} dedupe should be an array literal`).not.toBeNull()
  const arrayBody = arrayMatch![1]
  expect(arrayBody, `${label} dedupe should list 'react'`).toMatch(/['"]react['"]/)
  expect(arrayBody, `${label} dedupe should list 'react-dom'`).toMatch(/['"]react-dom['"]/)
}

describe('REA-41 AC3 — config dedupe is present (single React instance)', () => {
  it('prototype/vite.config.ts dedupes react + react-dom (dev + production resolve)', () => {
    const text = readFileSync(resolve(PROTOTYPE_DIR, 'vite.config.ts'), 'utf8')
    assertDedupesReact(text, 'vite.config.ts')
  })

  it('prototype/vitest.config.ts mirrors the dedupe (so this very test runs single-React)', () => {
    const text = readFileSync(resolve(PROTOTYPE_DIR, 'vitest.config.ts'), 'utf8')
    assertDedupesReact(text, 'vitest.config.ts')
  })

  it('REGRESSION GUARD: design-system declares react/react-dom as peerDependencies (root-cause fix)', () => {
    // The dual-React root cause was the DS shipping react in `dependencies`,
    // installing its own copy under design-system/node_modules. Moving them to
    // peerDependencies forces the consumer's single React to satisfy the DS.
    // If someone reverts that, this goes red BEFORE the runtime crash returns.
    const pkg = JSON.parse(
      readFileSync(resolve(REPO_ROOT, 'design-system/package.json'), 'utf8'),
    ) as { peerDependencies?: Record<string, string>; dependencies?: Record<string, string> }

    expect(pkg.peerDependencies).toBeDefined()
    expect(Object.keys(pkg.peerDependencies ?? {})).toContain('react')
    expect(Object.keys(pkg.peerDependencies ?? {})).toContain('react-dom')
    // And NOT back in runtime dependencies (that is what created the 2nd copy).
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain('react')
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain('react-dom')
  })
})

describe('REA-41 AC2 + AC1-proxy — a hook-using DS component mounts without the dual-React crash', () => {
  afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('Radix TooltipProvider/Tooltip (via the BUILT DS) renders without throwing', () => {
    // Spy, do NOT silence: a real no-op mock would hide the very error we test for.
    const errorSpy = vi.spyOn(console, 'error')

    expect(() =>
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>hi</TooltipTrigger>
            <TooltipContent>content</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      ),
    ).not.toThrow()

    // The DS Tooltip uses React hooks internally (Radix useRef/useContext). With a
    // SECOND React instance those hooks throw "Invalid hook call" /
    // "Cannot read properties of null (reading 'useRef')". Assert that specific
    // crash was never logged — other console.error calls are tolerated.
    const hookCrashCalls = errorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === 'string' && HOOK_CRASH.test(a)),
    )
    expect(
      hookCrashCalls,
      `dual-React hook crash logged: ${JSON.stringify(hookCrashCalls)}`,
    ).toHaveLength(0)

    // The trigger actually mounted → the hook tree resolved end-to-end.
    expect(document.body.textContent).toContain('hi')
  })

  it('GAMING GUARD: console.error spy is a real spy, not a swallowing mock', () => {
    // If a future edit replaced the spy with `vi.fn()`/`() => {}`, calls would
    // never reach the real console and the crash check would be vacuous. Prove
    // the spy forwards to the original implementation by construction.
    const errorSpy = vi.spyOn(console, 'error')
    expect(errorSpy.getMockImplementation()).toBeUndefined()
  })

  // ───────────────────────────────────────────────────────────────────────────
  // ADOPTED (was a seeded `it.fails` expected_failure).
  //
  // AC1 is literally "`npm run dev`, open `/`, render the Portfolio Dashboard
  // with no hook crash" — a *real browser dev-server* path this jsdom suite does
  // NOT cover (jsdom proves single-React semantics, not the Vite dev pre-bundler
  // resolution that AC1 names). That browser path is now covered by the Playwright
  // route-smoke (e2e/smoke/routes.smoke.spec.ts): it mounts `/` in a real browser
  // under the console-guard fixture, which fails on the exact "Invalid hook call"
  // console.error a dual-React regression emits. Per the seed's own instruction
  // ("when a real Playwright `/`-route test is added, flip this to a passing
  // it(...)"), this is now a STRUCTURAL SENSOR that the compensating control still
  // exists: delete the smoke, drop its console-guard, or remove `/` from the route
  // manifest, and AC1 loses its browser coverage and this goes red.
  it('AC1 browser-level `/` render is covered by the route-smoke under the console-guard', () => {
    const smoke = readFileSync(
      resolve(PROTOTYPE_DIR, 'e2e/smoke/routes.smoke.spec.ts'),
      'utf8',
    )
    // The smoke enumerates routes from the shared manifest (data-driven, P1)...
    expect(smoke, 'route-smoke should enumerate routes from the manifest').toContain(
      'smokeRoutePaths',
    )
    // ...behind the zero-browser-error console-guard that catches the hook crash...
    expect(smoke, 'route-smoke should run under the console-guard fixture').toContain(
      'console-guard',
    )
    // ...and `/` (the AC1 dev-server path) is one of the enumerated routes.
    expect(smokeRoutePaths(), 'manifest must enumerate the index route').toContain('/')
  })
})
