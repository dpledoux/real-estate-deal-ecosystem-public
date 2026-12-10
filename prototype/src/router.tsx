import {
  createRouter,
  createRoute,
  createRootRoute,
} from '@tanstack/react-router';
import { DealPage } from '@/pages/DealPage';
import { PortfolioDashboardPage } from '@/pages/PortfolioDashboardPage';
import { SourcingStage } from '@/features/sourcing/SourcingStage';
import { LOIStage } from '@/features/loi/LOIStage';
import { DDStage } from '@/features/dd/DDStage';
import { UnderwritingStage } from '@/features/underwriting/UnderwritingStage';
import { CapitalRaiseStage } from '@/features/capital-raise/CapitalRaiseStage';
import { ClosingStage } from '@/features/closing/ClosingStage';
import { SourcingLOIStage } from '@/features/sourcing-loi/SourcingLOIStage';
import { AMExitStage } from '@/features/am-exit/AMExitStage';

// --- Route IDs (no magic strings) ---
// DEAL_ID + the stage-segment list are owned by the pure-data route manifest
// (src/routes.manifest.ts) so the route-smoke e2e -- which can't import this
// React-heavy module -- enumerates the same routes. The literal paths below stay
// explicit because TanStack needs them literal for typed `to`/navigate inference;
// `router.routes.test.ts` asserts the live tree here matches the manifest, so the
// two can't silently drift. (Import DEAL_ID from '@/routes.manifest', not here.)

// --- Root route ---
const rootRoute = createRootRoute();

// --- Index: / → Portfolio Dashboard ---
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: PortfolioDashboardPage,
});

// --- Deal route (layout) ---
const dealRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deal/$dealId',
  component: DealPage,
});

// --- Stage tab routes (nested under DealPage outlet) ---
const sourcingRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/sourcing',
  component: SourcingStage,
});

const loiRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/loi',
  component: LOIStage,
});

const underwritingRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/underwriting',
  component: UnderwritingStage,
});

const ddRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/dd',
  component: DDStage,
});

const closingRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/closing',
  component: ClosingStage,
});

const capitalRaiseRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/capital-raise',
  component: CapitalRaiseStage,
});

const sourcingLoiRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/sourcing-loi',
  component: SourcingLOIStage,
});

const assetManagementExitRoute = createRoute({
  getParentRoute: () => dealRoute,
  path: '/asset-management-exit',
  component: AMExitStage,
});

// --- Route tree ---
const routeTree = rootRoute.addChildren([
  indexRoute,
  dealRoute.addChildren([
    sourcingRoute,
    loiRoute,
    underwritingRoute,
    ddRoute,
    closingRoute,
    capitalRaiseRoute,
    sourcingLoiRoute,
    assetManagementExitRoute,
  ]),
]);

export const router = createRouter({ routeTree });

// TypeScript: register router for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
