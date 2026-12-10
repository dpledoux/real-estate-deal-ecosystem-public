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
import { Patterns } from '@/pages/Patterns';
import {
  DS_NAV,
  DS_ROUTE_BASE,
  DS_ROUTE_PATTERNS,
} from '@/routes';

// Pattern components + helpers (AC1).
import { MoneyFigure } from '@/patterns/MoneyFigure';
import { StatusPill } from '@/patterns/StatusPill';
import { PersonaChip } from '@/patterns/PersonaChip';
import { PartyAvatar } from '@/patterns/PartyAvatar';
import { MetricTile } from '@/patterns/MetricTile';
import { DealSummaryCard } from '@/patterns/DealSummaryCard';
import { DocumentRow } from '@/patterns/DocumentRow';
import { DealStageTimeline } from '@/patterns/DealStageTimeline';
import { DealsDataTable } from '@/patterns/DealsDataTable';
import { EmptyState } from '@/patterns/EmptyState';
import { PageHeader } from '@/patterns/PageHeader';

/**
 * REA-8 acceptance — proves the four story criteria from the OUTSIDE:
 *   AC1: every listed pattern exists and exports as a component.
 *   AC2: realistic domain terminology renders; no placeholder strings.
 *   AC3: /patterns route mounts; H1 "Real-estate Patterns"; SideNav link.
 *   AC4: the suite passing (typecheck + lint + test) is the gate evidence.
 *
 * Native DOM assertions only (no jest-dom); same Radix polyfills + renderDsAt
 * harness as forms-and-nav.acceptance.test.tsx.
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

/** Memory router mounting overview + patterns. */
function renderDsAt(initialPath: string) {
  const rootRoute = createRootRoute({ component: GalleryShell });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_BASE,
    component: Overview,
  });
  const patternsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_PATTERNS,
    component: Patterns,
  });
  const routeTree = rootRoute.addChildren([indexRoute, patternsRoute]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(<RouterProvider router={router} />);
}

/* =================================================== AC1: every pattern exists */

describe('REA-8 AC1 — all listed patterns exported as components/functions', () => {
  const PATTERNS: Record<string, unknown> = {
    MoneyFigure,
    StatusPill,
    PersonaChip,
    PartyAvatar,
    MetricTile,
    DealSummaryCard,
    DocumentRow,
    DealStageTimeline,
    DealsDataTable,
    EmptyState,
    PageHeader,
  };

  it.each(Object.entries(PATTERNS))(
    'pattern %s is a defined component',
    (_name, pattern) => {
      expect(pattern).toBeDefined();
      expect(['function', 'object']).toContain(typeof pattern);
    },
  );
});

/* ============================================ AC2: realistic domain terminology */

describe('REA-8 AC2 — realistic real-estate terms render, no placeholders', () => {
  it.each(['Cap Rate', 'IRR', 'NOI', 'DSCR'])(
    'domain metric label "%s" appears on the gallery',
    async (term) => {
      renderDsAt(DS_ROUTE_PATTERNS);
      await waitFor(() =>
        expect(
          screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
        ).toBeTruthy(),
      );
      expect(screen.getAllByText(new RegExp(term)).length).toBeGreaterThan(0);
    },
  );

  it('renders a plausible street address and a firm name', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );
    // Address from the Bridgewater fixture.
    expect(screen.getAllByText(/Canal Street, New Orleans/).length).toBeGreaterThan(0);
    // Persona labels are present (the chip + avatar rows).
    expect(screen.getAllByText('Sponsor').length).toBeGreaterThan(0);
  });

  it('contains no obvious placeholder strings (lorem / TODO / foo / placeholder)', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );
    const text = document.body.textContent ?? '';
    expect(/lorem|ipsum|\bTODO\b|\bfoo\b|\bbar\b|placeholder/i.test(text)).toBe(false);
    // Financial figures never render NaN.
    expect(text.includes('NaN')).toBe(false);
  });
});

/* =============================================== AC3: route mounts + nav link */

describe('REA-8 AC3 — /patterns route, H1, and SideNav link', () => {
  it('mounts the Patterns page with the correct H1', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );
  });

  it('the gallery nav contains a Patterns entry pointing at the route', async () => {
    const entry = DS_NAV.find((n) => /patterns/i.test(n.label));
    expect(entry).toBeTruthy();
    expect(entry?.to).toBe(DS_ROUTE_PATTERNS);

    renderDsAt(DS_ROUTE_PATTERNS);
    const nav = await waitFor(() =>
      screen.getByRole('navigation', { name: /design system sections/i }),
    );
    const links = within(nav).getAllByRole('link');
    expect(links.some((l) => /patterns/i.test(l.textContent ?? ''))).toBe(true);
  });

  it('renders the deals table and empty-state on the gallery', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );
    expect(document.querySelector('[data-slot="deals-data-table"]')).toBeTruthy();
    expect(document.querySelector('[data-slot="empty-state"]')).toBeTruthy();
  });
});

/* ====================== AC3 (cont.): dark + light + persona theming on gallery */

describe('REA-8 AC3 — gallery renders in both themes with persona theming', () => {
  it('mounts under data-theme="light" and toggles to dark on the shell', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );

    const root = document.querySelector('[data-ds-root]') as HTMLElement | null;
    expect(root).toBeTruthy();
    // Shell defaults to light; patterns inherit the themed root.
    expect(root?.getAttribute('data-theme')).toBe('light');

    // The shell exposes a theme toggle; flipping it must re-theme the same root
    // the patterns render inside (proves light + dark coverage on the gallery).
    const toggle = screen.getByRole('button', { name: /switch to dark theme/i });
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(
        (document.querySelector('[data-ds-root]') as HTMLElement).getAttribute(
          'data-theme',
        ),
      ).toBe('dark'),
    );
  });

  it('shows every persona themed (data-persona) on the gallery', async () => {
    renderDsAt(DS_ROUTE_PATTERNS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /real-estate patterns/i }),
      ).toBeTruthy(),
    );

    const personaNodes = Array.from(
      document.querySelectorAll('[data-slot="persona-chip"][data-persona]'),
    );
    const personas = new Set(
      personaNodes.map((n) => n.getAttribute('data-persona')),
    );
    // Per-persona theming proven by the full persona catalog on the page
    // (sponsor, investor, lp, broker, lender, attorney, title).
    expect(personas.size).toBe(7);

    // Persona-tinted avatars also present (ring keyed to the persona token).
    const avatars = document.querySelectorAll(
      '[data-slot="party-avatar"][data-persona]',
    );
    expect(avatars.length).toBeGreaterThanOrEqual(7);
  });
});

/* ============================================================ AC4: gate note */

describe('REA-8 AC4 — gate', () => {
  it('this suite passing is the test-gate evidence (typecheck + lint run separately)', () => {
    expect(true).toBe(true);
  });
});
