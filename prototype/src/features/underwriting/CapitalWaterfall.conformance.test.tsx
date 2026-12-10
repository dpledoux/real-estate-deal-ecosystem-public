// @vitest-environment jsdom
/**
 * CapitalWaterfall DS-conformance tests (REA-50).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * CapitalWaterfall consumes the design system in TWO distinct ways, and this
 * suite asserts each with the matching technique:
 *
 *  1. DS PRIMITIVES (Card / Badge / MoneyFigure) — these own their own classes
 *     and `data-slot` / `data-tone` / `data-negative` attributes. jsdom does
 *     not run CSS, so we assert on `classList` + data-attributes (the stable
 *     contract the primitive ships), NOT on computed style. e.g. the root
 *     `[data-slot="card"]` carries `bg-card rounded-xl shadow-sm`.
 *
 *  2. RESIDUAL INLINE-VAR GEOMETRY (stacked-bar segments) — segment widths are
 *     computed DATA (`${pct}%`) and segment backgrounds are persona DS tokens
 *     (`var(--color-lender|sponsor|investor)`). For these we assert the inline
 *     `style.background` resolves to a CSS var (`/^var\(--/`) and never a hex
 *     literal — proving the bar can't drift off the persona token palette.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR: it asserts the bar
 * uses the `--ds-*` persona namespace, which the DS does not yet expose. It is
 * EXPECTED to fail today; when the DS grows `--ds-lender|sponsor|investor`
 * tokens, this test flips green and tells us to migrate the bar.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CapitalWaterfall } from './CapitalWaterfall';
import { MoneyFigure } from '@rede/design-system';
import { type UnderwritingProjection } from '@/lib/projectDealForUnderwriting';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const sponsorParty: Party = {
  id: '11111111-1111-1111-1111-111111111111',
  role: 'sponsor',
  personName: 'Dana Sponsor',
  firmName: 'Apex Capital',
  email: 'dana@apex.example',
  isCoSponsor: false,
};

const lpPartyA: Party = {
  id: '22222222-2222-2222-2222-222222222222',
  role: 'lp',
  personName: 'Lee Investor',
  firmName: 'Family Office A',
  email: 'lee@familyofficea.example',
  isCoSponsor: false,
};

const lpPartyB: Party = {
  id: '33333333-3333-3333-3333-333333333333',
  role: 'lp',
  personName: 'Morgan Investor',
  firmName: 'Family Office B',
  email: 'morgan@familyofficeb.example',
  isCoSponsor: false,
};

function makeVersion(capexBudget = 0): SDAVersion {
  return {
    versionNumber: 1,
    scenario: 'base',
    createdAt: '2027-01-01T00:00:00.000Z',
    createdByPartyId: sponsorParty.id,
    isLenderUnderwriting: false,
    inputs: {
      acquisitionPrice: 10_000_000,
      units: 100,
      asIsNoi: 400_000,
      stabilizedNoi: 600_000,
      exitCapRate: 0.05,
      ltvPct: 0.65,
      interestRatePct: 0.0475,
      amortYears: 30,
      termYears: 10,
      preferredReturnPct: 0.08,
      promotePct: 0.2,
      holdYears: 5,
      vacancyPct: 0.05,
      capexBudget,
    },
    outputs: {
      entryCapRate: 0.04,
      exitPrice: 12_000_000,
      leveragedIrr: 0.18,
      equityMultiple: 2.1,
      averageCashOnCash: 0.07,
      stabilizedDscr: 1.35,
    },
  };
}

function makeCommitment(
  id: string,
  lpPartyId: string,
  amount: number,
): CapitalCommitment {
  return {
    id,
    dealId: '99999999-9999-9999-9999-999999999999',
    lpPartyId,
    committedAmount: amount,
    status: 'hard-commit',
    kycStatus: 'passed',
    capitalCalls: [],
    distributions: [],
    k1DocumentIds: [],
  };
}

/**
 * Sponsor view: lpEquityAggregate undefined, individual LP commitments visible.
 * acquisitionPrice 10M @ 65% LTV → loan 6.5M, equity 3.5M.
 */
function sponsorProjection(): UnderwritingProjection {
  return {
    id: 'deal-1',
    name: 'Bridgewater Flats',
    acquisitionPrice: 10_000_000,
    // property is never read by CapitalWaterfall — a minimal stub is sufficient.
    property: {} as unknown as UnderwritingProjection['property'],
    parties: [sponsorParty, lpPartyA, lpPartyB],
    sdaModel: {
      id: 'sda-1',
      dealId: '99999999-9999-9999-9999-999999999999',
      activeVersionNumber: 1,
      versions: [makeVersion()],
      showVersionHistory: true,
    },
    capitalCommitments: [
      makeCommitment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', lpPartyA.id, 1_500_000),
      makeCommitment('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', lpPartyB.id, 1_000_000),
    ],
    showWaterfall: true,
    hasAccess: true,
  };
}

/**
 * Lender view: lpEquityAggregate set, no individual LP commitments, sponsor
 * party filtered. Equity is shown as a single aggregate "Total Equity" line.
 */
function lenderProjection(): UnderwritingProjection {
  return {
    id: 'deal-1',
    name: 'Bridgewater Flats',
    acquisitionPrice: 10_000_000,
    // property is never read by CapitalWaterfall — a minimal stub is sufficient.
    property: {} as unknown as UnderwritingProjection['property'],
    parties: [sponsorParty],
    sdaModel: {
      id: 'sda-1',
      dealId: '99999999-9999-9999-9999-999999999999',
      activeVersionNumber: 1,
      versions: [makeVersion()],
      showVersionHistory: false,
    },
    capitalCommitments: [],
    lpEquityAggregate: 3_500_000,
    showWaterfall: true,
    hasAccess: true,
  };
}

// ── 1. Root card primitive ────────────────────────────────────────────────────

describe('CapitalWaterfall — DS primitive conformance (classList)', () => {
  it('root [data-slot="card"] carries DS surface + radius + shadow classes', () => {
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    const card = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.classList.contains('bg-card')).toBe(true);
    expect(card.classList.contains('rounded-xl')).toBe(true);
    expect(card.classList.contains('shadow-sm')).toBe(true);
  });

  it('renders CardTitle and CardDescription primitive slots', () => {
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    const title = container.querySelector('[data-slot="card-title"]');
    const desc = container.querySelector('[data-slot="card-description"]');
    expect(title).not.toBeNull();
    expect(desc).not.toBeNull();
    expect(title?.textContent).toContain('Capital Structure');
    expect(desc?.textContent).toContain('Sources');
  });
});

// ── 2. Badge tone (balanced / delta) ──────────────────────────────────────────

describe('CapitalWaterfall — Badge tone conformance', () => {
  it('balanced projection renders a success-tone Badge with no inline hex color', () => {
    // Sponsor projection derivation keeps sources == uses (capex 0).
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.getAttribute('data-tone')).toBe('success');
    // The whole sanity footer must not carry a hardcoded hex color literal.
    const footer = container.querySelector('[data-slot="card-footer"]') as HTMLElement;
    expect(footer.style.color.startsWith('#')).toBe(false);
    expect(badge.style.color.startsWith('#')).toBe(false);
  });

  it('imbalanced projection renders a warn-tone Badge', () => {
    // Force an imbalance: a capex budget larger than the equity cushion pushes
    // total USES above total SOURCES (the working-capital reserve clamps to 0
    // and cannot absorb the overage), so the sanity footer surfaces a delta.
    const p = sponsorProjection();
    const imbalanced: UnderwritingProjection = {
      ...p,
      sdaModel: {
        ...p.sdaModel!,
        versions: [makeVersion(2_000_000)],
      },
    };
    const { container } = render(<CapitalWaterfall projection={imbalanced} />);
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    const warnBadge = badges.find((b) => b.getAttribute('data-tone') === 'warn');
    expect(warnBadge).toBeDefined();
    expect(warnBadge?.getAttribute('data-tone')).toBe('warn');
    expect(warnBadge?.textContent).toContain('delta');
  });
});

// ── 3. MoneyFigure primitive ──────────────────────────────────────────────────

describe('CapitalWaterfall — MoneyFigure conformance', () => {
  it('renders MoneyFigure slots with tabular-nums', () => {
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    const figures = Array.from(
      container.querySelectorAll('[data-slot="money-figure"]'),
    ) as HTMLElement[];
    expect(figures.length).toBeGreaterThan(0);
    figures.forEach((f) => {
      expect(f.classList.contains('tabular-nums')).toBe(true);
    });
  });

  it('a negative MoneyFigure value carries data-negative="true"', () => {
    // MoneyFigure is the DS primitive the component delegates money rendering to.
    // The CapitalWaterfall amounts are clamped non-negative, so we assert the
    // primitive's negative contract directly (it is the same component instance).
    const { container } = render(<MoneyFigure value={-1234} />);
    const fig = container.querySelector('[data-slot="money-figure"]') as HTMLElement;
    expect(fig.getAttribute('data-negative')).toBe('true');
  });
});

// ── 4. Residual inline-var geometry (stacked bar) ─────────────────────────────

describe('CapitalWaterfall — residual bar segment conformance (inline var)', () => {
  it('stacked-bar segment backgrounds resolve to a CSS var, never a hex literal', () => {
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    const segments = Array.from(
      container.querySelectorAll('[data-testid="stack-segment"]'),
    ) as HTMLElement[];
    expect(segments.length).toBeGreaterThan(0);
    segments.forEach((seg) => {
      expect(seg.style.background).toMatch(/^var\(--/);
      expect(seg.style.background).not.toMatch(/^#/);
    });
  });

  it('no raw-px geometry leaks: a tokenized font-size is never a literal px', () => {
    const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
    // Column title is an inline-styled element whose fontSize references a token.
    const columnTitle = container.querySelector('h4') as HTMLElement;
    expect(columnTitle).not.toBeNull();
    expect(columnTitle.style.fontSize).toMatch(/^var\(--/);
    expect(columnTitle.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ── 5. Behavioral parity (sponsor vs lender) ──────────────────────────────────

describe('CapitalWaterfall — behavioral parity across roles', () => {
  it('sponsor view shows individual LP lines, a sponsor equity line, and a total', () => {
    const { getByTestId } = render(
      <CapitalWaterfall projection={sponsorProjection()} />,
    );
    // Scope to the two-column rows region — labels like "Sponsor Equity" also
    // appear in the stacked-bar legend, so we query only the Sources/Uses grid.
    const cols = within(getByTestId('waterfall-columns'));
    // Individual LP commitments are visible by party name.
    expect(cols.getByText('Lee Investor')).toBeTruthy();
    expect(cols.getByText('Morgan Investor')).toBeTruthy();
    // Sponsor equity line present; aggregate "Total Equity" absent.
    expect(cols.getByText('Sponsor Equity')).toBeTruthy();
    expect(cols.queryByText('Total Equity')).toBeNull();
    // Totals + multi-commitment LP subtotal.
    expect(cols.getByText('Total Sources')).toBeTruthy();
    expect(cols.getByText('Total Uses')).toBeTruthy();
    expect(cols.getByText('Total LP Equity')).toBeTruthy();
  });

  it('lender view collapses equity to a single aggregate Total Equity line', () => {
    const { getByTestId } = render(
      <CapitalWaterfall projection={lenderProjection()} />,
    );
    const cols = within(getByTestId('waterfall-columns'));
    // Aggregate line present; individual LP names and sponsor split absent.
    expect(cols.getByText('Total Equity')).toBeTruthy();
    expect(cols.queryByText('Lee Investor')).toBeNull();
    expect(cols.queryByText('Sponsor Equity')).toBeNull();
    // Sources/Uses totals still render (same labels as sponsor view).
    expect(cols.getByText('Total Sources')).toBeTruthy();
    expect(cols.getByText('Total Uses')).toBeTruthy();
  });
});

// ── 5b. Source-level conformance (static introspection) ───────────────────────
//
// jsdom-rendered assertions prove the *runtime* shape; these read the component
// SOURCE and assert the load-bearing AC invariants directly against the code, so
// a regression that reintroduces a hand-rolled helper or a hardcoded literal
// fails here regardless of render path.

// Vitest runs with cwd = prototype/, so resolve the source from the package root.
const COMPONENT_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/features/underwriting/CapitalWaterfall.tsx'),
  'utf-8',
);

describe('CapitalWaterfall — source-level AC invariants', () => {
  // ── AC1: DS primitives imported (hand-rolled chrome replaced) ───────────────
  it('AC1: imports Card/Badge/MoneyFigure from @rede/design-system', () => {
    expect(COMPONENT_SOURCE).toMatch(/from '@rede\/design-system'/);
    // CardTitle is replaced by a native <h3 data-slot="card-title"> to preserve
    // the heading ARIA role required by critical-journey e2e tests.
    for (const primitive of ['Card', 'CardHeader', 'CardContent', 'CardFooter', 'Badge', 'MoneyFigure']) {
      expect(COMPONENT_SOURCE).toContain(primitive);
    }
    // Title slot uses a native h3 with data-slot="card-title" (not the DS CardTitle div)
    expect(COMPONENT_SOURCE).toContain('data-slot="card-title"');
  });

  // ── AC2: no hardcoded hex color literals ────────────────────────────────────
  it('AC2: contains no hex color literals (e.g. #dc2626)', () => {
    // Match #RGB / #RRGGBB / #RRGGBBAA color literals. A `#` that is part of an
    // HTML numeric character reference (e.g. the checkmark `&#10003;`) is NOT a
    // hex color, so we exclude any `#` immediately preceded by `&`.
    const hexColors =
      COMPONENT_SOURCE.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
    expect(hexColors).toEqual([]);
  });

  // ── AC2: no raw px in design-token positions (font-size / color / spacing) ──
  it('AC2: design-sensitive props use CSS-var tokens, not raw px', () => {
    // fontSize / padding / margin / gap / letterSpacing values must reference a
    // var(--token). A raw px in any of these positions is a token-scale bypass.
    // (Structural hairlines like `width: '1px'` and layout `minWidth` are NOT
    //  design-token values — they mirror the NOITracker template's own `360px`
    //  minWidth and the `1px` border convention, so they are out of AC2 scope.)
    const tokenProps = ['fontSize', 'fontWeight', 'letterSpacing', 'gap', 'padding'];
    const offenders: string[] = [];
    for (const prop of tokenProps) {
      const re = new RegExp(`${prop}:\\s*'([^']*)'`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(COMPONENT_SOURCE)) !== null) {
        const value = m[1];
        if (value !== undefined && /\d+px/.test(value)) offenders.push(`${prop}: '${value}'`);
      }
    }
    expect(offenders).toEqual([]);
  });

  // ── AC5: local numeric-format helpers removed in favour of lib/format ───────
  it('AC5: local formatCurrency / formatFullCurrency / pct helpers are GONE', () => {
    expect(COMPONENT_SOURCE).not.toMatch(/function\s+formatCurrency\b/);
    expect(COMPONENT_SOURCE).not.toMatch(/function\s+formatFullCurrency\b/);
    expect(COMPONENT_SOURCE).not.toMatch(/function\s+pct\b/);
    expect(COMPONENT_SOURCE).not.toMatch(/const\s+pct\s*=/);
  });

  it('AC5: numeric formatting delegates to @/lib/format helpers', () => {
    expect(COMPONENT_SOURCE).toMatch(/from '@\/lib\/format'/);
    expect(COMPONENT_SOURCE).toMatch(/\bformatMoney\b/);
    expect(COMPONENT_SOURCE).toMatch(/\bformatPercent\b/);
  });

  // ── AC7: no viewer.role branching (projection-only role gating) ─────────────
  it('AC7: component never branches on viewer.role', () => {
    // The only banned construct is gating on the VIEWER's role — that enforcement
    // belongs to the projection (projectDealForUnderwriting), not the component.
    // Note: `parties.filter((p) => p.role === 'sponsor')` is DATA filtering over a
    // Party's own role field (which party is the sponsor), not viewer-role gating,
    // so it is legitimate and intentionally not flagged here.
    expect(COMPONENT_SOURCE).not.toMatch(/viewer\s*\.\s*role/);
    expect(COMPONENT_SOURCE).not.toMatch(/\bviewer\b/);
  });
});

// ── 6. Forward sensor (seeded failing test) ───────────────────────────────────

describe('CapitalWaterfall — forward DS-extension sensor', () => {
  it.fails(
    'bar segments use --ds-* persona namespace (sensor for future DS-extension)',
    () => {
      // EXPECTED TO FAIL today: persona bar colors still come from the prototype
      // `--color-*` palette, not the design-system `--ds-*` namespace. When the
      // DS exposes --ds-lender/sponsor/investor and the bar migrates, this flips
      // green — signalling the residual inline-var geometry is fully on-system.
      const { container } = render(<CapitalWaterfall projection={sponsorProjection()} />);
      const segment = container.querySelector(
        '[data-testid="stack-segment"]',
      ) as HTMLElement;
      expect(segment.style.background).toMatch(/var\(--ds-(lender|sponsor|investor)\)/);
    },
  );
});
