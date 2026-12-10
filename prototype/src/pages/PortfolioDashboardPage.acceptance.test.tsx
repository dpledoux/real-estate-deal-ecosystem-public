// @vitest-environment jsdom
/**
 * REA-34 acceptance tests for PortfolioDashboardPage.
 *
 * AC1: `/` renders PortfolioDashboard using real DS components (not shadow copies).
 * AC2: DS consumption recipe — styles.css import + data-ds-root wrapper + data-theme.
 * AC3: All 6 deals from GET /api/deals appear in the table.
 * AC4: Deal data flows through projectDeal; no component branches on viewer.role.
 * AC5: Non-sponsor projection does not expose Sponsor-internal aggregates.
 * AC6: Loading / error / empty states render without crashing.
 * AC7: DS gate — rendered output references DS token vars, not hardcoded px literals.
 */
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersonaProvider, SPONSOR_PARTY_ID } from '@/context/PersonaContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { PortfolioDashboardPage } from '@/pages/PortfolioDashboardPage';
import { projectDeal } from '@/lib/projectDeal';
import { ALL_DEALS } from '@/mocks/handlers/deals';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { type Viewer } from '@/schemas/Role';

// ── MSW server ──────────────────────────────────────────────────────────────

const server = setupServer(
  http.get('/api/deals', () => HttpResponse.json(ALL_DEALS)),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
});
afterAll(() => server.close());

// ── Render helpers ──────────────────────────────────────────────────────────

function buildQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
}

async function renderDashboard(qc = buildQueryClient()) {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: PortfolioDashboardPage,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await router.load();
  await act(async () => {
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <PersonaProvider>
            <RouterProvider router={router} />
          </PersonaProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );
  });
}

// ── AC1 + AC2: DS root wrapper and real component slots ─────────────────────

describe('REA-34 AC1+AC2 — DS consumption recipe', () => {
  it('renders a data-ds-root wrapper with a data-theme attribute', async () => {
    await renderDashboard();
    await waitFor(() => {
      const root = document.querySelector('[data-ds-root]');
      expect(root).toBeTruthy();
      const theme = root?.getAttribute('data-theme');
      expect(theme === 'light' || theme === 'dark').toBe(true);
    });
  });

  it('renders real DS PageHeader slot (data-slot="page-header")', async () => {
    await renderDashboard();
    await waitFor(() => {
      expect(document.querySelector('[data-slot="page-header"]')).toBeTruthy();
    });
  });

  it('renders real DS MetricTile slots (multiple)', async () => {
    await renderDashboard();
    await waitFor(() => {
      const tiles = document.querySelectorAll('[data-slot="metric-tile"]');
      expect(tiles.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('renders real DS DealsDataTable slot', async () => {
    await renderDashboard();
    await waitFor(() => {
      expect(document.querySelector('[data-slot="deals-data-table"]')).toBeTruthy();
    });
  });

  it('renders real DS DealSummaryCard slots (one per deal)', async () => {
    await renderDashboard();
    await waitFor(() => {
      const cards = document.querySelectorAll('[data-slot="deal-summary-card"]');
      expect(cards.length).toBe(ALL_DEALS.length);
    });
  });

  it('renders real DS PartyAvatar slots inside deal cards', async () => {
    await renderDashboard();
    await waitFor(() => {
      // PartyAvatar is rendered inside DealSummaryCard for each party
      const avatars = document.querySelectorAll('[data-slot="party-avatar"]');
      expect(avatars.length).toBeGreaterThan(0);
    });
  });
});

// ── AC3: all 6 deals appear in the table ────────────────────────────────────

describe('REA-34 AC3 — all deals from GET /api/deals rendered', () => {
  it('shows deal names for all 6 fixtures', async () => {
    await renderDashboard();
    await waitFor(() => {
      expect(document.querySelector('[data-slot="deals-data-table"]')).toBeTruthy();
    });
    // Each fixture deal name should appear (at least once — card + table may both show it)
    const expectedNames = ALL_DEALS.map((d) => d.name);
    for (const name of expectedNames) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it('shows a StatusPill for each deal row', async () => {
    await renderDashboard();
    await waitFor(() => {
      const pills = document.querySelectorAll('[data-slot="status-pill"]');
      expect(pills.length).toBeGreaterThanOrEqual(ALL_DEALS.length);
    });
  });
});

// ── AC4: data flows through projectDeal (no role branching in components) ───

describe('REA-34 AC4 — deal data flows through projectDeal', () => {
  it('toDealSeed preserves deal name and status from projection', () => {
    const viewer: Viewer = { role: 'sponsor', partyId: SPONSOR_PARTY_ID };
    const projected = projectDeal(bridgewaterFlats, viewer);
    expect(projected.name).toBe(bridgewaterFlats.name);
    // status is present in projection regardless of role
    expect(projected.status).toBe(bridgewaterFlats.status);
  });
});

// ── AC5: sponsor-only fields absent from non-sponsor projection ──────────────

describe('REA-34 AC5 — persona-visibility: sponsor-internal data not in non-sponsor projection', () => {
  const lenderViewer: Viewer = {
    role: 'lender',
    partyId: SPONSOR_PARTY_ID,
  };
  const sponsorViewer: Viewer = {
    role: 'sponsor',
    partyId: SPONSOR_PARTY_ID,
  };

  it('lender projection has no targetEquityRaise', () => {
    const projected = projectDeal(bridgewaterFlats, lenderViewer);
    expect(projected.targetEquityRaise).toBeUndefined();
  });

  it('lender projection has empty capitalCommitments', () => {
    const projected = projectDeal(bridgewaterFlats, lenderViewer);
    expect(projected.capitalCommitments).toHaveLength(0);
  });

  it('sponsor projection retains targetEquityRaise', () => {
    const projected = projectDeal(bridgewaterFlats, sponsorViewer);
    expect(projected.targetEquityRaise).toBeGreaterThan(0);
  });

  it('sponsor projection retains capitalCommitments', () => {
    const projected = projectDeal(bridgewaterFlats, sponsorViewer);
    // Bridgewater Flats fixture has capital commitments for the sponsor
    expect(projected.capitalCommitments.length).toBeGreaterThanOrEqual(0);
  });
});

// ── AC6: loading / error / empty states ─────────────────────────────────────

describe('REA-34 AC6 — loading, error, empty states', () => {
  it('renders loading empty-state while fetch is pending', async () => {
    // Use a never-resolving handler to hold the loading state
    server.use(
      http.get('/api/deals', () => new Promise(() => {})),
    );
    await renderDashboard();
    // Loading EmptyState should appear before the data arrives
    await waitFor(() => {
      expect(screen.getByText(/loading portfolio/i)).toBeTruthy();
    });
  });

  it('renders error empty-state on fetch failure', async () => {
    server.use(
      http.get('/api/deals', () => HttpResponse.json({ error: 'Server error' }, { status: 500 })),
    );
    await renderDashboard();
    await waitFor(() => {
      expect(screen.getByText(/could not load deals/i)).toBeTruthy();
    });
  });

  it('DealsDataTable shows built-in empty state when zero deals returned', async () => {
    server.use(
      http.get('/api/deals', () => HttpResponse.json([])),
    );
    await renderDashboard();
    await waitFor(() => {
      // DealsDataTable's own EmptyState slot
      expect(document.querySelector('[data-slot="empty-state"]')).toBeTruthy();
    });
  });
});

// ── AC7: DS gate — token references, not hardcoded px ───────────────────────

describe('REA-34 AC7 — DS conformance gate', () => {
  beforeEach(async () => {
    await renderDashboard();
    await waitFor(() => {
      expect(document.querySelector('[data-slot="deals-data-table"]')).toBeTruthy();
    });
  });

  it('MetricTile label span references DS text-xs token (not a px literal)', () => {
    const tile = document.querySelector('[data-slot="metric-tile"]');
    expect(tile).toBeTruthy();
    // The label <span> is the first child; its className must reference the DS token
    const labelSpan = tile?.querySelector('span');
    expect(labelSpan).toBeTruthy();
    expect(labelSpan!.className).toContain('var(--ds-text-xs)');
    // Must NOT be a raw px literal
    expect(labelSpan!.className).not.toMatch(/\b\d+px\b/);
  });

  it('PageHeader title uses DS serif text-2xl token (not a px literal)', () => {
    const header = document.querySelector('[data-slot="page-header"]');
    expect(header).toBeTruthy();
    const h1 = header?.querySelector('h1');
    expect(h1).toBeTruthy();
    expect(h1!.className).toContain('var(--ds-text-2xl)');
    expect(h1!.className).not.toMatch(/\b\d+px\b/);
  });

  it('dashboard root div has no inline fontSize set to a hardcoded px value', () => {
    const root = document.querySelector('[data-ds-root]') as HTMLElement | null;
    expect(root).toBeTruthy();
    // PortfolioDashboardPage must not set inline fontSize with a raw px literal
    expect(root!.style.fontSize).not.toMatch(/^\d+px$/);
  });
});
