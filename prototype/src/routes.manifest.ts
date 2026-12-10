/**
 * Route manifest — the pure-data source of truth for the app's route shape
 * (Regression-Spine Pillar 1: data-driven route enumeration).
 *
 * WHY a separate manifest instead of reading `router.tsx` directly: the route
 * objects in `router.tsx` import the whole React/page graph, which the Playwright
 * esbuild loader cannot resolve (no `@/` alias, no CSS transform). This file is
 * PURE DATA — no React / CSS / alias imports — so the route-smoke spec can import
 * it via a relative path and enumerate a browser URL per route.
 *
 * Drift is prevented from BOTH sides:
 *   - `e2e/smoke/routes.smoke.spec.ts` mounts every URL from `smokeRoutePaths()`,
 *   - `src/router.routes.test.ts` asserts the LIVE `router.flatRoutes` tree
 *     equals what this manifest describes — so a route added to `router.tsx`
 *     without updating the manifest (or vice-versa) turns that guard red.
 *
 * The literal route paths still live explicitly in `router.tsx` (TanStack needs
 * them literal for typed `<Link to>` / `navigate({ to })` inference); this
 * manifest is the data mirror the tests trust.
 */

/** The deal slug the smoke + journeys exercise (a real, resolvable fixture). */
export const DEAL_ID = 'bridgewater-flats' as const

/**
 * Stage-tab path segments nested under `/deal/$dealId`, in display order.
 * Keep in lockstep with `router.tsx`'s deal child routes — `router.routes.test.ts`
 * enforces it.
 */
export const STAGE_SEGMENTS = [
  'sourcing',
  'loi',
  'underwriting',
  'dd',
  'closing',
  'capital-raise',
  'sourcing-loi',
  'asset-management-exit',
] as const

export type StageSegment = (typeof STAGE_SEGMENTS)[number]

/**
 * Concrete browser URLs for the route-smoke: the index, the deal layout, and one
 * per stage segment. The single place that knows how a segment maps to a URL.
 */
export function smokeRoutePaths(dealId: string = DEAL_ID): string[] {
  return [
    '/',
    `/deal/${dealId}`,
    ...STAGE_SEGMENTS.map((segment) => `/deal/${dealId}/${segment}`),
  ]
}
