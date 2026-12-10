import {
  createRouter,
  createRoute,
  createRootRoute,
} from '@tanstack/react-router';
import { GalleryShell } from '@/GalleryShell';
import { Overview } from '@/pages/Overview';
import { Foundations } from '@/pages/Foundations';
import { FormsAndNav } from '@/pages/FormsAndNav';
import { SurfacesFeedbackData } from '@/pages/SurfacesFeedbackData';
import { Patterns } from '@/pages/Patterns';
import {
  DS_ROUTE_BASE,
  DS_ROUTE_FORMS_NAV,
  DS_ROUTE_SURFACES,
  DS_ROUTE_PATTERNS,
} from '@/routes';

// --- Root: the GalleryShell renders the nav + <Outlet /> ---
const rootRoute = createRootRoute({ component: GalleryShell });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: DS_ROUTE_BASE,
  component: Overview,
});

const foundationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/foundations',
  component: Foundations,
});

const formsAndNavRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: DS_ROUTE_FORMS_NAV,
  component: FormsAndNav,
});

const surfacesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: DS_ROUTE_SURFACES,
  component: SurfacesFeedbackData,
});

const patternsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: DS_ROUTE_PATTERNS,
  component: Patterns,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  foundationsRoute,
  formsAndNavRoute,
  surfacesRoute,
  patternsRoute,
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
