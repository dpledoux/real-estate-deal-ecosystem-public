// @vitest-environment jsdom
/**
 * Route-tree guard (Regression-Spine Pillar 1) — the "reads routeTree" half.
 *
 * The route-smoke e2e enumerates browser URLs from the pure-data manifest
 * (src/routes.manifest.ts). THIS test imports the REAL `router` and asserts its
 * live flattened tree is exactly the set the manifest describes — so the two
 * cannot drift: a route added to router.tsx without the manifest (or a manifest
 * entry with no real route) turns this red, BEFORE the smoke would silently miss
 * or over-cover it.
 *
 * The router tree carries the param token `$dealId` (the manifest's concrete
 * DEAL_ID is only for building smoke URLs), so we compare against `$dealId`.
 */
import { describe, expect, it } from 'vitest'
import { router } from '@/router'
import { STAGE_SEGMENTS } from '@/routes.manifest'

const PARAM = '$dealId'

/** Strip a trailing slash (except the root) so '/x/' and '/x' compare equal. */
function normalize(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path
}

const expectedPaths: string[] = [
  '/',
  `/deal/${PARAM}`,
  ...STAGE_SEGMENTS.map((segment) => `/deal/${PARAM}/${segment}`),
].sort()

describe('Regression-Spine P1 — live router tree matches the route manifest', () => {
  it('the live router routesByPath is exactly the manifest-described set (no drift)', () => {
    const actualPaths = Array.from(
      new Set(Object.keys(router.routesByPath).map(normalize)),
    )
      .filter((p) => p && p !== '__root__' && p !== '/__root__')
      .sort()

    expect(actualPaths).toEqual(expectedPaths)
  })
})
