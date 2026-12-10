// @vitest-environment jsdom
/**
 * PropertyOverview DS-conformance tests (REA-63).
 *
 * PropertyOverview now consumes the design-system `Table`/`TableHeader`/
 * `TableBody`/`TableRow`/`TableHead`/`TableCell` primitives for the rent-roll
 * and comparable-sales tables. jsdom does not run CSS, so the DS table cells
 * (class-based, no inline styles) are asserted via `data-slot` markers and
 * structure — NOT via `element.style.*`. Inline-styled survivors (the upside
 * cell, native headings) keep their token assertions.
 *
 *  A. DS PRIMITIVE PRESENCE — Table/Card/Badge slots render in the full view.
 *  B. TOKEN ASSERTIONS — the inline-styled survivors reference DS tokens, no px.
 *  C. BADGE TONE — the property-type Badge owns no inline hex.
 *  D. ARIA PRESERVATION — native h3/h4/h5 headings survive the DS swap.
 *  E. PERSONA VISIBILITY — full view = 2 tables, no locked notice; summary view
 *     = 0 tables + a locked EmptyState.
 *  F. SOURCE INVARIANTS — no bare HTML table elements, no dead styles.*, DS
 *     import present, no hex literals, no role branching.
 *  G. EDGE CASES — empty rentRoll / empty recentComps render no table.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PropertyOverview } from './PropertyOverview';
import { type SourcingPropertyView } from '@/lib/projectDealForSourcing';
import { type Property } from '@/schemas/Property';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const baseProperty: Property = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Bridgewater Flats',
  addressLine1: '100 River Rd',
  city: 'Austin',
  state: 'TX',
  postalCode: '78701',
  market: 'Austin',
  submarket: 'East Austin',
  propertyType: 'multifamily',
  units: 120,
  yearBuilt: 1998,
  condition: 'good',
  currentAvgRent: 1_450,
  marketAvgRent: 1_700,
  occupancyPct: 0.94,
  currentNoi: 1_200_000,
  askingPrice: 18_000_000,
  rentRoll: [],
  photos: [],
  valueAddDescription: 'Renovate units to capture market rents.',
};

const fullViewFixture: SourcingPropertyView = {
  property: baseProperty,
  capRate: 0.066,
  rentRoll: [
    { unitType: '1BR/1BA', count: 60, occupiedCount: 57, avgRent: 1_450, marketRent: 1_700 },
    { unitType: '2BR/2BA', count: 60, occupiedCount: 56, avgRent: 1_900, marketRent: 1_900 },
  ],
  valueAddDescription: 'Renovate units to capture market rents.',
  marketContext: {
    submarket: 'East Austin',
    recentComps: [
      { name: 'Riverside Lofts', salePrice: 17_500_000, capRate: 0.065, saleDate: '2026-01-15' },
      { name: 'Maple Court', salePrice: 14_200_000, capRate: 0.062, saleDate: '2025-11-02' },
    ],
    demographicNotes: 'Population up 4% YoY.',
    employmentNote: 'Tech employers expanding nearby.',
  },
  photos: [],
  isFullView: true,
};

const summaryViewFixture: SourcingPropertyView = {
  property: baseProperty,
  capRate: undefined,
  rentRoll: [],
  valueAddDescription: undefined,
  marketContext: undefined,
  photos: [],
  isFullView: false,
};

const ACQ_PRICE = 18_000_000;

function renderFull(overrides: Partial<SourcingPropertyView> = {}) {
  return render(
    <PropertyOverview propertyView={{ ...fullViewFixture, ...overrides }} acquisitionPrice={ACQ_PRICE} />,
  );
}

// ── A. DS-primitive presence (full view) ──────────────────────────────────────

describe('PropertyOverview — DS primitive presence (A)', () => {
  it('renders DS Table family + Card + Badge slots in the full view', () => {
    const { container } = renderFull();
    expect(container.querySelector('[data-slot="table"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-slot="table"]').length).toBe(2);
    expect(container.querySelector('[data-slot="table-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-body"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-row"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-head"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-cell"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });
});

// ── B. Token assertions (inline-styled survivors only) ────────────────────────

describe('PropertyOverview — token assertions on inline-styled survivors (B)', () => {
  it('the positive-upside cell uses the success color token (no hex/px)', () => {
    const { container } = renderFull();
    const cells = Array.from(
      container.querySelectorAll('[data-slot="table-cell"]'),
    ) as HTMLElement[];
    const positive = cells.find((c) => c.style.color === 'var(--color-success)');
    expect(positive, 'expected a positive-upside cell').toBeTruthy();
    expect(positive!.style.color).toBe('var(--color-success)');
    expect(positive!.style.color.startsWith('#')).toBe(false);
    expect(positive!.style.color).not.toMatch(/^\d+px$/);
  });

  it('the zero/negative-upside cell uses the muted text token', () => {
    const { container } = renderFull();
    const cells = Array.from(
      container.querySelectorAll('[data-slot="table-cell"]'),
    ) as HTMLElement[];
    const muted = cells.find((c) => c.style.color === 'var(--color-text-muted)');
    expect(muted, 'expected a zero/negative-upside cell').toBeTruthy();
    expect(muted!.style.color).toBe('var(--color-text-muted)');
  });

  it('the section title <h4> uses DS font-size + font-weight tokens', () => {
    const { container } = renderFull();
    const h4 = container.querySelector('h4') as HTMLElement;
    expect(h4.style.fontSize).toBe('var(--font-size-base)');
    expect(h4.style.fontWeight).toBe('var(--font-weight-semibold)');
  });

  it('the sub-section title <h5> uses the DS small font-size token', () => {
    const { container } = renderFull();
    const h5 = container.querySelector('h5') as HTMLElement;
    expect(h5.style.fontSize).toBe('var(--font-size-sm)');
  });
});

// ── C. Badge tone not hardcoded ───────────────────────────────────────────────

describe('PropertyOverview — badge tone not hardcoded (C)', () => {
  it('the property-type Badge carries no inline hex color/background', () => {
    const { container } = renderFull();
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.style.color.startsWith('#')).toBe(false);
    expect(badge.style.background.startsWith('#')).toBe(false);
    expect(badge.style.backgroundColor.startsWith('#')).toBe(false);
  });
});

// ── D. ARIA heading preservation ──────────────────────────────────────────────

describe('PropertyOverview — ARIA heading preservation (D)', () => {
  it('keeps the property name reachable as a level-3 heading', () => {
    const { getByRole } = renderFull();
    expect(getByRole('heading', { level: 3, name: 'Bridgewater Flats' })).toBeTruthy();
  });

  it('keeps the section title reachable as a level-4 heading', () => {
    const { getByRole } = renderFull();
    expect(getByRole('heading', { level: 4, name: 'Financial Snapshot' })).toBeTruthy();
  });

  it('keeps "Recent Comparable Sales" reachable as a level-5 heading', () => {
    const { getByRole } = renderFull();
    expect(
      getByRole('heading', { level: 5, name: /Recent Comparable Sales/i }),
    ).toBeTruthy();
  });
});

// ── E. Persona visibility ─────────────────────────────────────────────────────

describe('PropertyOverview — persona visibility (E)', () => {
  it('full view renders 2 DS tables and no locked EmptyState', () => {
    const { container } = renderFull();
    expect(container.querySelectorAll('[data-slot="table"]').length).toBe(2);
    expect(container.querySelector('[data-slot="empty-state"]')).toBeNull();
  });

  it('summary view renders 0 DS tables and a locked EmptyState', () => {
    const { container } = render(
      <PropertyOverview propertyView={summaryViewFixture} acquisitionPrice={ACQ_PRICE} />,
    );
    expect(container.querySelectorAll('[data-slot="table"]').length).toBe(0);
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ── F. Source-level invariants ────────────────────────────────────────────────

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/sourcing/PropertyOverview.tsx'),
  'utf-8',
);

describe('PropertyOverview — source-level invariants (F)', () => {
  it('contains no bare HTML table elements', () => {
    expect(SRC).not.toMatch(/(<table[\s>]|<thead|<tbody|<th[\s>/]|<td[\s>/])/);
  });

  it('contains no dead styles.table / styles.th / styles.td references', () => {
    expect(SRC).not.toMatch(/(styles\.table|styles\.th|styles\.td)/);
  });

  it('uses the DS TableCell primitive', () => {
    expect(SRC).toContain('TableCell');
  });

  it('imports from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
  });

  it('contains no hex color literals', () => {
    expect(SRC).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });

  it('never branches on viewer.role', () => {
    expect(SRC).not.toMatch(/viewer\.role\s*[!=]==?/);
  });
});

// ── G. Edge cases ─────────────────────────────────────────────────────────────

describe('PropertyOverview — edge cases (G)', () => {
  it('full view with empty rentRoll renders no rent-roll table', () => {
    // marketContext also cleared so the only table candidate is the rent roll.
    const { container } = renderFull({ rentRoll: [], marketContext: undefined });
    expect(container.querySelectorAll('[data-slot="table"]').length).toBe(0);
  });

  it('full view with empty recentComps renders no comps table or h5', () => {
    const { container, queryByRole } = renderFull({
      rentRoll: [],
      marketContext: {
        submarket: 'East Austin',
        recentComps: [],
        demographicNotes: 'Population up 4% YoY.',
      },
    });
    expect(queryByRole('heading', { level: 5 })).toBeNull();
    expect(container.querySelectorAll('[data-slot="table"]').length).toBe(0);
  });
});

// ── H. Forward sensor (seeded failing test) ───────────────────────────────────
//
// expected_failure / model-upgrade sensor: red on `main` today, by design.
// The upside cell signals positive/negative via a HAND-INLINED `style.color`
// (`var(--color-success)` / `var(--color-text-muted)`) because the design system
// ships no tone-bearing numeric table cell. When the DS exposes a toned cell
// primitive (a `data-tone` contract, the way Badge / MoneyFigure already do),
// the inline color migrates onto a DS attribute and this flips green WITHOUT
// regression — that flip is the adopt signal. Recorded in the evidence file.

describe('PropertyOverview — forward DS-extension sensor (H)', () => {
  it.fails(
    'the positive-upside cell carries a DS data-tone marker [DS-gap: no toned table-cell primitive yet]',
    () => {
      const { container } = renderFull();
      const cells = Array.from(
        container.querySelectorAll('[data-slot="table-cell"]'),
      ) as HTMLElement[];
      // Today the success signal is an inline style.color, NOT a DS data-tone.
      const toned = cells.find((c) => c.getAttribute('data-tone') === 'success');
      expect(toned, 'expected a DS toned upside cell').toBeTruthy();
    },
  );
});
