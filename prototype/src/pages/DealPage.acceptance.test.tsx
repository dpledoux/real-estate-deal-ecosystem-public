// @vitest-environment jsdom
/// <reference types="node" />
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { useEffect, useRef } from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import {
  createRouter,
  createRoute,
  createRootRoute,
  RouterProvider,
  createMemoryHistory,
} from '@tanstack/react-router';
import { PersonaProvider, usePersona } from '@/context/PersonaContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { DealPage } from '@/pages/DealPage';
import { type Role } from '@/schemas/Role';

// DealSummaryCard is the real @rede/design-system import (REA-36) — no mock.
// The tab-bar tests rely on the real DS Button (variant="tab") from REA-40.
vi.mock('@/components/StageIndicator', () => ({ StageIndicator: () => null }));
vi.mock('@/components/PersonaSwitcher', () => ({ PersonaSwitcher: () => null }));

const STAGE_SEGMENTS = [
  'sourcing', 'loi', 'sourcing-loi', 'underwriting',
  'dd', 'closing', 'capital-raise', 'asset-management-exit',
];

const EXPECTED_TAB_LABELS = [
  'Sourcing', 'LOI', 'Sourcing + LOI', 'Underwriting',
  'Due Diligence', 'Closing', 'Capital Raise', 'AM + Exit',
];

function buildRouter(initialPath: string) {
  const rootRoute = createRootRoute();
  const dealRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/deal/$dealId',
    component: DealPage,
  });
  const stageRoutes = STAGE_SEGMENTS.map((seg) =>
    createRoute({
      getParentRoute: () => dealRoute,
      path: `/${seg}`,
      component: () => null,
    }),
  );
  const routeTree = rootRoute.addChildren([dealRoute.addChildren(stageRoutes)]);
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  return createRouter({ routeTree, history });
}

// Drives the PersonaContext to a non-default role on mount (PersonaSwitcher is
// mocked out, so we set the role directly through the same public hook the UI
// uses). Default render is the sponsor view; pass a role to switch.
function PersonaSetter({ role }: { role: Role }) {
  const { setRole } = usePersona();
  // Fire exactly once on mount. PersonaContext's setRole is a fresh closure on
  // every provider render, so depending on it (or re-running on viewer change)
  // creates an infinite render→setState→render loop that OOM-kills the worker.
  // A ref guard + empty-ish deps keeps this to a single role switch.
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    setRole(role);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-once
  }, []);
  return null;
}

async function renderDealPage(path: string, role?: Role) {
  const router = buildRouter(path);
  await router.load();
  await act(async () => {
    render(
      <ThemeProvider>
        <PersonaProvider>
          {role ? <PersonaSetter role={role} /> : null}
          <RouterProvider router={router} />
        </PersonaProvider>
      </ThemeProvider>,
    );
  });
  return router;
}

describe('DealPage — stage tab bar', () => {
  it('renders all 8 stage tabs with their labels', async () => {
    await renderDealPage('/deal/bridgewater-flats/dd');
    for (const label of EXPECTED_TAB_LABELS) {
      expect(screen.getByRole('tab', { name: label })).toBeDefined();
    }
  });

  it('marks the active route tab with aria-selected=true, others false', async () => {
    await renderDealPage('/deal/bridgewater-flats/dd');
    const ddTab = screen.getByRole('tab', { name: 'Due Diligence' });
    expect(ddTab.getAttribute('aria-selected')).toBe('true');
    const sourcingTab = screen.getByRole('tab', { name: 'Sourcing' });
    expect(sourcingTab.getAttribute('aria-selected')).toBe('false');
  });

  it('clicking a tab navigates to its route segment', async () => {
    const router = await renderDealPage('/deal/bridgewater-flats/dd');
    const sourcingTab = screen.getByRole('tab', { name: 'Sourcing' });
    await act(async () => {
      fireEvent.click(sourcingTab);
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/deal/bridgewater-flats/sourcing');
    });
  });
});

// ── REA-36: shadow-copy retirement acceptance ──────────────────────────────
//
// AC1 + AC2 are deterministic file-system / source-text checks: prove the
// retired shadow paths import in zero non-deleted files and that the deleted
// component files are gone from disk. All shadow components (including
// ui/button.tsx, deferred as R4 until REA-40 shipped variant="tab") are gone.

const SRC_ROOT = resolve(__dirname, '..'); // prototype/src

// Recursive readdirSync walker — enumerates every *.ts / *.tsx under
// prototype/src via Node fs (no import.meta.glob: eager raw globbing loaded the
// entire source tree into the worker heap and OOM-killed alongside the AC3/AC4
// React renders). Paths are returned with forward slashes so the existing
// substring matchers ('/components/deal/') stay portable across OSes.
function sourceFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.tsx?$/.test(entry.name)) {
        out.push(full.split('\\').join('/'));
      }
    }
  };
  walk(SRC_ROOT);
  return out;
}

// Read raw contents keyed by file path (lazy per-file read — only the bytes we
// scan, never the whole tree at once).
function sourceContents(): Array<{ path: string; text: string }> {
  return sourceFiles().map((path) => ({
    path,
    text: readFileSync(path, 'utf8'),
  }));
}

describe('REA-36 AC1 — retired shadow paths import in zero non-deleted files', () => {
  it('no source file imports from @/components/deal/*', () => {
    const offenders = sourceContents().filter(({ text }) =>
      /from\s+['"]@\/components\/deal\//.test(text),
    );
    expect(offenders.map((o) => o.path)).toEqual([]);
  });

  it('no source file imports the retired @/components/ui shadow primitives (card|badge|avatar|tooltip|button)', () => {
    const offenders = sourceContents().filter(({ text }) =>
      /from\s+['"]@\/components\/ui\/(card|badge|avatar|tooltip|button)['"]/.test(text),
    );
    expect(offenders.map((o) => o.path)).toEqual([]);
  });

  it('DealPage imports DealSummaryCard from @rede/design-system', () => {
    const dealPagePath = resolve(SRC_ROOT, 'pages', 'DealPage.tsx');
    const text = readFileSync(dealPagePath, 'utf8');
    expect(text).toMatch(
      /import\s*\{[^}]*\bDealSummaryCard\b[^}]*\}\s*from\s*['"]@rede\/design-system['"]/,
    );
    // And NOT from a shadow path.
    expect(text).not.toMatch(/DealSummaryCard[^;]*from\s*['"]@\/components\/deal/);
  });
});

describe('REA-36 AC2 — deleted shadow component files are absent from disk', () => {
  const DELETED_DEAL = [
    'DealSummaryCard.tsx',
    'MetricTile.tsx',
    'MoneyFigure.tsx',
    'PartyAvatar.tsx',
    'StatusPill.tsx',
  ];
  // All ui/ shadow primitives are deleted; button.tsx removed after REA-40 landed variant="tab".
  const DELETED_UI = ['card.tsx', 'badge.tsx', 'avatar.tsx', 'tooltip.tsx', 'button.tsx'];

  it.each(DELETED_DEAL)('components/deal/%s no longer exists', (file) => {
    expect(existsSync(resolve(SRC_ROOT, 'components', 'deal', file))).toBe(false);
  });

  it.each(DELETED_UI)('components/ui/%s no longer exists', (file) => {
    expect(existsSync(resolve(SRC_ROOT, 'components', 'ui', file))).toBe(false);
  });

  it('the entire components/deal shadow directory is gone', () => {
    expect(existsSync(resolve(SRC_ROOT, 'components', 'deal'))).toBe(false);
  });

  it('the entire components/ui shadow directory is gone', () => {
    // All primitives (including the R4-deferred button, superseded by REA-40) are deleted.
    expect(existsSync(resolve(SRC_ROOT, 'components', 'ui'))).toBe(false);
  });
});

// ── AC3: DS computed-style / structural conformance ────────────────────────
//
// Render DealPage with the REAL (unmocked) DS DealSummaryCard and assert the DS
// render signature: the DS host + card slot + metric-tile slots, and the
// ABSENCE of the shadow tree's token literals (--color-text-muted /
// --color-sponsor). Those literals appeared verbatim as Tailwind arbitrary
// values in the deleted shadow components; their presence in the rendered HTML
// would prove the shadow component rendered instead of the DS one.
describe('REA-36 AC3 — migrated DealPage conforms to the DS render', () => {
  it('renders the DS host + deal-summary-card + metric-tile slots', async () => {
    await renderDealPage('/deal/bridgewater-flats/dd');
    const container = document.body;

    // DS host element (DealPage root carries data-ds-root).
    expect(container.querySelector('[data-ds-root]')).not.toBeNull();
    // The DS DealSummaryCard's card slot.
    expect(
      container.querySelector('[data-slot="deal-summary-card"]'),
    ).not.toBeNull();
    // At least one DS metric tile (the KPI strip).
    expect(
      container.querySelectorAll('[data-slot="metric-tile"]').length,
    ).toBeGreaterThan(0);
  });

  it('the rendered HTML carries DS token classes, never the shadow token literals', async () => {
    // Render our own tree — do NOT rely on residual DOM from the previous test
    // (testing-library auto-cleanup wipes document.body between cases, so reading
    // document.body here without a fresh render would inspect an empty document
    // and trivially "pass" the negative asserts while failing the positive one).
    await renderDealPage('/deal/bridgewater-flats/dd');

    // The MSW response + React re-render can settle AFTER `act` returns, so the
    // DS token Tailwind classes may not be applied on the first query tick.
    // Retry until the DS signature shows up.
    //
    // Shadow discriminators (--color-text-muted / --color-sponsor) existed only
    // in the deleted shadow tree; their presence would prove a shadow component
    // rendered in place of the DS one. The positive --ds-* asserts the REAL DS
    // tokens the DS components emit as Tailwind arbitrary values (not a "has
    // some class" heuristic).
    await waitFor(
      () => {
        const card = document.querySelector('[data-slot="deal-summary-card"]');
        expect(card).not.toBeNull();
        const html = (card as HTMLElement).outerHTML;
        expect(html).toContain('--ds-text-muted');
        expect(html).toContain('--ds-sponsor');
        expect(html).not.toContain('--color-text-muted');
        expect(html).not.toContain('--color-sponsor');
      },
      { timeout: 3000 },
    );
  });
});

// ── AC4-persona: broker KPI visibility regression ──────────────────────────
//
// The broker projection drops the SDA model → toDealSeed yields capRate=null and
// omits irr/dscr. The DS MoneyFigure renders an em-dash + data-missing="true"
// for those, while price (not role-gated) keeps a real value. This proves the
// prototype→DS bridge carries the role-gating through to the DS render.
describe('REA-36 AC4-persona — broker sees masked KPI tiles, price intact', () => {
  it('cap rate / IRR / DSCR render as missing (em-dash) for the broker', async () => {
    await renderDealPage('/deal/bridgewater-flats/dd', 'broker');

    // At least three missing money-figures (capRate, irr, dscr) — em-dash.
    await waitFor(() => {
      const missing = document.querySelectorAll(
        '[data-slot="money-figure"][data-missing="true"]',
      );
      expect(missing.length).toBeGreaterThanOrEqual(3);
    });

    // Every missing figure shows the em-dash glyph, not NaN / a number.
    const missing = Array.from(
      document.querySelectorAll('[data-slot="money-figure"][data-missing="true"]'),
    );
    for (const node of missing) {
      expect(node.textContent).toContain('—');
      expect(node.textContent).not.toContain('NaN');
    }
  });

  it('the price tile still renders a real value for the broker (not role-gated)', async () => {
    await renderDealPage('/deal/bridgewater-flats/dd', 'broker');

    await waitFor(() => {
      expect(
        document.querySelector('[data-slot="deal-summary-card"]'),
      ).not.toBeNull();
    });

    // The price MoneyFigure is present and NOT missing — it carries a $ value.
    const figures = Array.from(
      document.querySelectorAll('[data-slot="money-figure"]'),
    );
    const priceFigure = figures.find(
      (f) =>
        (f.textContent ?? '').includes('$') &&
        f.getAttribute('data-missing') !== 'true',
    );
    expect(priceFigure).toBeDefined();
    expect(priceFigure?.textContent).toMatch(/\$\s?10M/);
  });
});
