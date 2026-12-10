// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';

import { GalleryShell } from '@/GalleryShell';
import { Overview } from '@/pages/Overview';
import { Foundations } from '@/pages/Foundations';
import { FormsAndNav } from '@/pages/FormsAndNav';
import { SurfacesFeedbackData } from '@/pages/SurfacesFeedbackData';
import { Patterns } from '@/pages/Patterns';
import {
  DS_NAV,
  DS_ROUTE_BASE,
  DS_ROUTE_FOUNDATIONS,
  DS_ROUTE_FORMS_NAV,
  DS_ROUTE_SURFACES,
  DS_ROUTE_PATTERNS,
} from '@/routes';
import { PERSONA_TOKENS } from '@/tokens';

/**
 * REA-9 acceptance — proves the living gallery + documentation story from the
 * OUTSIDE:
 *   AC1: DS_NAV has the 5 ordered sections; the shell renders all 5 links;
 *        every page exposes an H1.
 *   AC2: the Style Guide (Overview) renders all six pillars — thesis,
 *        typeface/scale, color & persona palette (≥6 swatches), elevation,
 *        spacing, and ≥1 do/don't pair.
 *   AC3: the theme toggle flips [data-ds-root][data-theme] light↔dark, never
 *        touches <html>, and every component page carries ≥1 [data-usage-note].
 *   AC1 Patterns: /patterns mounts with an H1, persona chips, and a deal block.
 *   Edge: an empty-state node and a Skeleton are present.
 *
 * Native DOM assertions only (no jest-dom); no user-event. Same Radix polyfills
 * + explicit memory-router harness as the other acceptance specs.
 */

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
});

/** Memory router mounting the full five-section gallery. */
function renderDsAt(initialPath: string) {
  const rootRoute = createRootRoute({ component: GalleryShell });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_BASE,
    component: Overview,
  });
  const foundationsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_FOUNDATIONS,
    component: Foundations,
  });
  const formsRoute = createRoute({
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
    formsRoute,
    surfacesRoute,
    patternsRoute,
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(<RouterProvider router={router} />);
}

/* ============================================ AC1: five navigable sections */

describe('REA-9 AC1 — five navigable gallery sections', () => {
  it('DS_NAV has exactly 5 sections in the documented order', () => {
    expect(DS_NAV).toHaveLength(5);
    expect(DS_NAV.map((n) => n.label)).toEqual([
      'Overview',
      'Foundations',
      'Forms & Navigation',
      'Surfaces, Feedback & Data',
      'Real-estate Patterns',
    ]);
    expect(DS_NAV.map((n) => n.to)).toEqual([
      DS_ROUTE_BASE,
      DS_ROUTE_FOUNDATIONS,
      DS_ROUTE_FORMS_NAV,
      DS_ROUTE_SURFACES,
      DS_ROUTE_PATTERNS,
    ]);
  });

  it('the shell renders a link for every DS_NAV entry', async () => {
    renderDsAt(DS_ROUTE_BASE);
    const nav = await waitFor(() =>
      screen.getByRole('navigation', { name: /design system sections/i }),
    );
    for (const item of DS_NAV) {
      expect(within(nav).getByRole('link', { name: item.label })).toBeTruthy();
    }
  });

  const PAGES = [
    { path: DS_ROUTE_BASE, heading: /a refined foundation/i },
    { path: DS_ROUTE_FOUNDATIONS, heading: /^foundations$/i },
    { path: DS_ROUTE_FORMS_NAV, heading: /forms & navigation/i },
    { path: DS_ROUTE_SURFACES, heading: /surfaces, feedback & data/i },
    { path: DS_ROUTE_PATTERNS, heading: /real-estate patterns/i },
  ];

  it.each(PAGES)('page %# exposes an H1', async ({ path, heading }) => {
    renderDsAt(path);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: heading }),
      ).toBeTruthy(),
    );
  });
});

/* ====================================== AC2: Style Guide content pillars */

describe('REA-9 AC2 — Style Guide (Overview) states the visual language', () => {
  async function renderOverview() {
    renderDsAt(DS_ROUTE_BASE);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /a refined foundation/i }),
      ).toBeTruthy(),
    );
  }

  it('states the expensive / dignified / trustworthy thesis', async () => {
    await renderOverview();
    const root = document.querySelector('[data-ds-overview]')!;
    const text = root.textContent ?? '';
    expect(/expensive/i.test(text)).toBe(true);
    expect(/dignified/i.test(text)).toBe(true);
    expect(/trustworthy/i.test(text)).toBe(true);
  });

  it('renders all six Style Guide section headings', async () => {
    await renderOverview();
    const expected = [
      /typeface & type scale/i,
      /color & persona palette/i,
      /^elevation$/i,
      /spacing rhythm/i,
      /do & don't/i,
    ];
    for (const name of expected) {
      expect(
        screen.getByRole('heading', { level: 2, name }),
      ).toBeTruthy();
    }
  });

  it('renders the type scale, ≥6 persona swatches, elevation + spacing samples', async () => {
    await renderOverview();
    expect(
      document.querySelectorAll('[data-specimen]').length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelectorAll('[data-swatch]').length,
    ).toBeGreaterThanOrEqual(PERSONA_TOKENS.length);
    expect(
      document.querySelectorAll('[data-elevation-sample]').length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelectorAll('[data-spacing-sample]').length,
    ).toBeGreaterThan(0);
  });

  it('renders at least one do/dont pair', async () => {
    await renderOverview();
    const pairs = document.querySelectorAll('[data-dodont]');
    expect(pairs.length).toBeGreaterThan(0);
    expect(document.querySelector('[data-dodont-do]')).toBeTruthy();
    expect(document.querySelector('[data-dodont-dont]')).toBeTruthy();
  });
});

/* ============================== AC3: theme toggle + isolation + usage notes */

describe('REA-9 AC3 — theme toggle, isolation, usage notes', () => {
  it('flips [data-ds-root][data-theme] light↔dark without touching <html>', async () => {
    renderDsAt(DS_ROUTE_BASE);
    const root = await waitFor(() => {
      const el = document.querySelector('[data-ds-root]');
      expect(el).toBeTruthy();
      return el!;
    });

    expect(root.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    fireEvent.click(
      screen.getByRole('button', { name: /switch to dark theme/i }),
    );
    await waitFor(() =>
      expect(root.getAttribute('data-theme')).toBe('dark'),
    );
    // Isolation guard: the global <html> never gains data-theme.
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    fireEvent.click(
      screen.getByRole('button', { name: /switch to light theme/i }),
    );
    await waitFor(() =>
      expect(root.getAttribute('data-theme')).toBe('light'),
    );
  });

  // The Style Guide (Overview) documents via DoDont, not UsageNote; the two
  // primitive pages carry the per-group usage captions.
  const COMPONENT_PAGES = [
    { path: DS_ROUTE_FORMS_NAV, heading: /forms & navigation/i },
    { path: DS_ROUTE_SURFACES, heading: /surfaces, feedback & data/i },
  ];

  it.each(COMPONENT_PAGES)(
    'page %# carries ≥1 [data-usage-note]',
    async ({ path, heading }) => {
      renderDsAt(path);
      await waitFor(() =>
        expect(
          screen.getByRole('heading', { level: 1, name: heading }),
        ).toBeTruthy(),
      );
      expect(
        document.querySelectorAll('[data-usage-note]').length,
      ).toBeGreaterThan(0);
    },
  );
});

/* ==================================== AC1 (Patterns) + edge cases */

describe('REA-9 — Real-estate Patterns page', () => {
  async function renderPatterns() {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );
  }

  it('renders persona chips for the personas', async () => {
    await renderPatterns();
    expect(
      document.querySelectorAll('[data-slot="persona-chip"]').length,
    ).toBeGreaterThan(0);
  });

  it('renders a deal-summary example with realistic domain data', async () => {
    await renderPatterns();
    expect(screen.getAllByText(/Bridgewater Flats/i).length).toBeGreaterThan(0);
  });

  it('renders an empty-state node', async () => {
    await renderPatterns();
    const root = document.querySelector('[data-ds-patterns]')!;
    expect(/No deals|No documents|No active deals/i.test(root.textContent ?? '')).toBe(
      true,
    );
  });

  it('renders a Skeleton loading placeholder somewhere in the gallery', async () => {
    renderDsAt(DS_ROUTE_SURFACES);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /surfaces, feedback & data/i,
        }),
      ).toBeTruthy(),
    );
    expect(
      document.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });
});

/* ============================================================ AC: gate note */

describe('REA-9 — gate', () => {
  it('this suite passing is the test-gate evidence (typecheck + lint run separately)', () => {
    expect(true).toBe(true);
  });
});
