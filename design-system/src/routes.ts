/**
 * Central route constants for the standalone gallery. No magic strings: the
 * router, GalleryShell nav, and tests all import from here.
 *
 * The gallery is served at the root of its own dev server, so Overview lives at
 * `/` and Foundations at `/foundations`.
 */
export const DS_ROUTE_BASE = '/' as const;
export const DS_ROUTE_OVERVIEW = '/' as const;
export const DS_ROUTE_FOUNDATIONS = '/foundations' as const;
export const DS_ROUTE_FORMS_NAV = '/forms-and-nav' as const;
export const DS_ROUTE_SURFACES = '/surfaces-feedback-data' as const;
export const DS_ROUTE_PATTERNS = '/patterns' as const;

export const DS_NAV = [
  { to: DS_ROUTE_OVERVIEW, label: 'Overview', exact: true },
  { to: DS_ROUTE_FOUNDATIONS, label: 'Foundations', exact: false },
  { to: DS_ROUTE_FORMS_NAV, label: 'Forms & Navigation', exact: false },
  { to: DS_ROUTE_SURFACES, label: 'Surfaces, Feedback & Data', exact: false },
  { to: DS_ROUTE_PATTERNS, label: 'Real-estate Patterns', exact: false },
] as const;

export type DsRoute =
  | typeof DS_ROUTE_OVERVIEW
  | typeof DS_ROUTE_FOUNDATIONS
  | typeof DS_ROUTE_FORMS_NAV
  | typeof DS_ROUTE_SURFACES
  | typeof DS_ROUTE_PATTERNS;
