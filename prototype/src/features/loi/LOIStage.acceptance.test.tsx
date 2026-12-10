// @vitest-environment jsdom
/**
 * LOIStage acceptance tests (REA-90) — "Remove the duplicate summary on /loi".
 *
 * User story: LOIStage's bespoke summary strip (Purchase Price / Days to Close /
 * EMD Status / Contingencies) echoed LOITracker's own metrics row. The strip has
 * been deleted so /loi shows a SINGLE authoritative summary.
 *
 * These are acceptance assertions proving the story from the outside — distinct
 * from the per-component conformance suite. Coverage map:
 *
 *   AC1 — /loi shows a SINGLE summary of the LOI's key terms, not two stacked
 *         echoing rows.                                        → describe "AC1"
 *   AC2 — LOIStage's bespoke summary strip and LOITracker's metrics row no
 *         longer duplicate the same fields/values.             → describe "AC2"
 *
 * Plus one expected-fail forward sensor (the model-upgrade tripwire), recorded
 * in the evidence file: the EMD Status / Target Close metric columns adopt the
 * DS MetricTile pattern.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOIStage } from './LOIStage';
import { PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { type Role, type Viewer } from '@/schemas/Role';

// ── Test harness: render LOIStage as an arbitrary persona ──────────────────────

const SPONSOR_PARTY = '550e8400-e29b-41d4-a716-446655440001';
const LP_PARTY = '550e8400-e29b-41d4-a716-446655440010';

function viewerFor(role: Role): Viewer {
  return { role, partyId: role === 'lp' ? LP_PARTY : SPONSOR_PARTY };
}

function renderAs(role: Role) {
  const ctx: PersonaContextType = {
    viewer: viewerFor(role),
    setRole: () => {},
    setLpPartyId: () => {},
  };
  return render(
    <PersonaContext.Provider value={ctx}>
      <LOIStage />
    </PersonaContext.Provider>,
  );
}

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/loi/LOIStage.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// AC1 — /loi shows a SINGLE summary (the duplicate strip is gone)
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — AC1: a single authoritative summary', () => {
  it('renders NO bespoke summary strip in the DOM', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-testid="summary-strip"]')).toBeNull();
  });

  it('the LOIStage source no longer declares the summary-strip markup or styles', () => {
    expect(SRC).not.toMatch(/data-testid="summary-strip"/);
    for (const key of ['summaryStrip', 'summaryItem', 'summaryKey', 'summaryVal', 'summaryDivider']) {
      expect(SRC, key).not.toMatch(new RegExp(`\\b${key}\\b`));
    }
  });

  it('the single surviving summary is the DS MetricTile metrics row (>= 1 tile)', () => {
    const { container } = renderAs('sponsor');
    const tiles = container.querySelectorAll('[data-slot="metric-tile"]');
    expect(tiles.length).toBeGreaterThanOrEqual(1);
  });

  it('drops the dead summary helpers that fed the removed strip', () => {
    for (const helper of ['fmtCurrency', 'daysUntil', 'daysToClose', 'contingentsOutstanding', 'emdStatusLabel']) {
      expect(SRC, helper).not.toMatch(new RegExp(`\\b${helper}\\b`));
    }
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC2 — no duplicated fields/values between the strip and the metrics row
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — AC2: no duplicated summary fields', () => {
  it('the strip-only "Days to Close" label no longer appears anywhere', () => {
    const { queryAllByText } = renderAs('sponsor');
    expect(queryAllByText(/Days to Close/i)).toHaveLength(0);
  });

  it('the strip is absent, so its fields cannot echo the metrics row', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-testid="summary-strip"]')).toBeNull();
    // The authoritative metrics row still exists — the single source of summary.
    expect(container.querySelectorAll('[data-slot="metric-tile"]').length).toBeGreaterThanOrEqual(1);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Expected-failure forward sensor (red-on-main; model-upgrade tripwire)
// ════════════════════════════════════════════════════════════════════════════
//
// The single authoritative summary is LOITracker's DS MetricTile metrics row.
// Purchase Price + EMD already use DS MetricTile, but "EMD Status" and "Target
// Close" remain bespoke <div>/<span> stat columns. The DS ships MetricTile, which
// fits them — so this is a legitimate forward sensor, EXPECTED TO FAIL on main.
// It flips green when those two columns migrate onto DS MetricTile (tile count
// rises from 2 to >= 4). Recorded as the issue's expected_failure in the
// evidence file.

describe('LOIStage — G: forward sensor (expected fail)', () => {
  it.fails('the EMD Status / Target Close metric columns adopt the DS MetricTile pattern', () => {
    const { container } = renderAs('sponsor');
    const tiles = container.querySelectorAll('[data-slot="metric-tile"]');
    // Purchase Price + EMD + EMD Status + Target Close = 4 conformant tiles.
    expect(tiles.length).toBeGreaterThanOrEqual(4);
  });
});
