// @vitest-environment jsdom
/**
 * LOITracker DS-conformance tests (REA-77).
 *
 * After REA-77 LOITracker is rebuilt on `@rede/design-system` primitives
 * (Card / Table / Badge / Button / MetricTile / MoneyFigure). These tests assert
 * the DS primitive contract (data-slot), the token-only inline-style survivors
 * (var(--…) references, since jsdom does not resolve custom properties), the
 * preserved heading role (REA-50 guard), the persona-visibility branches gated
 * by projection fields, and source-level no-literal invariants.
 *
 * The component reads ONLY the LoiProjectedView projection and never branches on
 * viewer.role — Section F backstops that with a source-level introspection.
 *
 * Section G seeds the single forward sensor: the negotiation tracker is
 * hand-rolled because the DS has no event-list / timeline primitive yet — that
 * it.fails flips green the day a DS negotiation-event pattern lands.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LOITracker } from './LOITracker';
import { type LoiProjectedView } from '@/lib/projectDealForLoi';

// ── Local fixture (all conditional branches present) ───────────────────────────

function makeLoi(overrides: Partial<LoiProjectedView> = {}): LoiProjectedView {
  return {
    status: 'signed',
    signedDate: '2026-03-15T00:00:00.000Z',
    expirationDate: '2026-06-15T00:00:00.000Z',
    purchasePrice: 40_000_000,
    contingencies: [
      {
        type: 'title',
        description: 'Clean title commitment',
        daysToRemove: 21,
        status: 'pending',
        isLegalTerm: true,
        isFinancingTerm: false,
      },
      {
        type: 'financing',
        description: 'Financing contingency',
        daysToRemove: 45,
        status: 'pending',
        isLegalTerm: false,
        isFinancingTerm: true,
      },
    ],
    emd: 500_000,
    emdStatus: 'deposited',
    closingDateTarget: '2026-07-01T00:00:00.000Z',
    sellerCarryback: 2_000_000,
    assumptions: 'Assumes existing agency debt at 4.2%.',
    versions: [
      {
        versionNumber: 1,
        date: '2026-02-01T00:00:00.000Z',
        fromParty: 'Buyer (Sponsor)',
        summary: 'Initial offer at $39.0M.',
        purchasePrice: 39_000_000,
      },
      {
        versionNumber: 2,
        date: '2026-02-20T00:00:00.000Z',
        fromParty: 'Seller',
        summary: 'Counter at $40.0M.',
        purchasePrice: 40_000_000,
      },
    ],
    negotiationTrack: [
      {
        party: 'Buyer (Sponsor)',
        date: '2026-02-01T00:00:00.000Z',
        action: 'submitted',
        note: 'Opening LOI submitted.',
      },
      {
        party: 'Seller',
        date: '2026-02-20T00:00:00.000Z',
        action: 'countered',
        note: 'Counter on price + EMD.',
      },
    ],
    canDownload: true,
    highlightLegalTerms: false,
    ...overrides,
  };
}

describe('LOITracker — DS conformance (REA-77)', () => {
  // Each test renders its own DOM; clean up between so query helpers never see
  // a sibling render's nodes.
  afterEach(() => cleanup());

  // ── A. DS primitive presence ──────────────────────────────────────────────
  describe('A. DS primitive presence', () => {
    it('renders DS Card / Table / Badge / Button / MetricTile / MoneyFigure', () => {
      const { container } = render(<LOITracker loi={makeLoi()} />);
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="table"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="metric-tile"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
    });

    it('status pill is a DS Badge with variant=outline', () => {
      const { container } = render(<LOITracker loi={makeLoi()} />);
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.getAttribute('data-variant')).toBe('outline');
    });

    it.each([
      ['signed', 'success'],
      ['expired', 'danger'],
      ['voided', 'danger'],
      ['draft', 'warn'],
      ['negotiating', 'warn'],
    ] as const)('status %s maps the status Badge to tone %s', (status, tone) => {
      const { container } = render(
        <LOITracker loi={makeLoi({ status, contingencies: [] })} />,
      );
      // The status pill is the first badge in the status header.
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.getAttribute('data-tone')).toBe(tone);
    });
  });

  // ── B. Token assertions (inline-style survivors) ──────────────────────────
  describe('B. Token assertions', () => {
    it('a section <h4> uses font-weight-semibold + letter-spacing tokens (no raw px)', () => {
      const { container } = render(<LOITracker loi={makeLoi()} />);
      const h4 = container.querySelector('[data-slot="card-title"]') as HTMLElement;
      expect(h4).not.toBeNull();
      expect(h4.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(h4.style.letterSpacing).toMatch(/^var\(--letter-spacing-[a-z]+\)$/);
      expect(h4.style.fontSize).not.toMatch(/^\d+px$/);
      expect(h4.style.fontWeight).not.toMatch(/^\d+$/);
    });

    it('a table head cell uses spacing tokens (no raw px padding)', () => {
      const { container } = render(<LOITracker loi={makeLoi()} />);
      const th = container.querySelector('[data-slot="table-head"]') as HTMLElement;
      expect(th).not.toBeNull();
      expect(th.style.padding).not.toMatch(/^\d+px/);
      expect(th.style.fontSize).toBe('var(--font-size-2xs)');
    });
  });

  // ── C. Semantic color tokens ──────────────────────────────────────────────
  describe('C. Semantic color tokens', () => {
    it('legal contingency renders an attorney-tone Badge (no rgba in source)', () => {
      const { container } = render(
        <LOITracker loi={makeLoi({ highlightLegalTerms: true })} />,
      );
      const attorneyBadge = container.querySelector('[data-tone="attorney"]');
      expect(attorneyBadge).not.toBeNull();
      expect(attorneyBadge?.textContent).toContain('Legal');
    });

    it('all-pending contingencies → outstanding count uses warn token', () => {
      const { getByText } = render(<LOITracker loi={makeLoi()} />);
      // Both fixture contingencies are pending → "2/2".
      const count = getByText('2/2') as HTMLElement;
      expect(count.style.color).toBe('var(--color-warn)');
    });

    it('all-satisfied contingencies → outstanding count uses success token', () => {
      const { getByText } = render(
        <LOITracker
          loi={makeLoi({
            contingencies: [
              {
                type: 'title',
                description: 'Clean title commitment',
                daysToRemove: 21,
                status: 'satisfied',
                isLegalTerm: true,
                isFinancingTerm: false,
              },
            ],
          })}
        />,
      );
      const count = getByText('0/1') as HTMLElement;
      expect(count.style.color).toBe('var(--color-success)');
    });
  });

  // ── D. ARIA heading preservation (REA-50 guard) ───────────────────────────
  describe('D. Heading role preserved (REA-50)', () => {
    it('every section title is a native <h4 data-slot="card-title">', () => {
      const { getAllByRole } = render(<LOITracker loi={makeLoi()} />);
      const headings = getAllByRole('heading', { level: 4 });
      expect(headings.length).toBeGreaterThan(0);
      for (const h of headings) {
        expect(h.tagName).toBe('H4');
        expect(h.getAttribute('data-slot')).toBe('card-title');
      }
    });
  });

  // ── E. Persona-visibility branches (load-bearing) ─────────────────────────
  describe('E. Persona-visibility branches', () => {
    it('versions + negotiationTrack undefined → both sections absent', () => {
      const { queryByText } = render(
        <LOITracker loi={makeLoi({ versions: undefined, negotiationTrack: undefined })} />,
      );
      expect(queryByText('Amendment History')).toBeNull();
      expect(queryByText('Negotiation Tracker')).toBeNull();
    });

    it('versions + negotiationTrack populated → both headings present', () => {
      const { getByText } = render(<LOITracker loi={makeLoi()} />);
      expect(getByText('Amendment History')).toBeTruthy();
      expect(getByText('Negotiation Tracker')).toBeTruthy();
    });

    it('canDownload false → no DS Button', () => {
      const { container } = render(<LOITracker loi={makeLoi({ canDownload: false })} />);
      expect(container.querySelector('[data-slot="button"]')).toBeNull();
    });

    it('canDownload true → DS Button present', () => {
      const { container } = render(<LOITracker loi={makeLoi({ canDownload: true })} />);
      expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
    });

    it('empty contingencies → Contingencies section absent', () => {
      const { queryByText } = render(<LOITracker loi={makeLoi({ contingencies: [] })} />);
      expect(queryByText('Contingencies')).toBeNull();
    });

    it('sellerCarryback present → Seller Carryback row rendered; undefined → absent', () => {
      // Sponsor/broker projections carry a value; lender/attorney/summary set it
      // undefined. The row must follow the projection field, not viewer.role.
      const withCarry = render(<LOITracker loi={makeLoi({ sellerCarryback: 2_000_000 })} />);
      expect(withCarry.queryByText('Seller Carryback')).toBeTruthy();
      cleanup();
      const noCarry = render(<LOITracker loi={makeLoi({ sellerCarryback: undefined })} />);
      expect(noCarry.queryByText('Seller Carryback')).toBeNull();
    });

    it('highlightLegalTerms true → legal-view filtered note rendered on Contingencies', () => {
      // Attorney projection sets highlightLegalTerms; the "Legal view (filtered)"
      // note is a projection-driven persona-visible difference.
      const { getByText } = render(
        <LOITracker loi={makeLoi({ highlightLegalTerms: true })} />,
      );
      expect(getByText(/Legal view \(filtered\)/)).toBeTruthy();
    });

    it('highlightLegalTerms false → no legal-view note', () => {
      const { queryByText } = render(
        <LOITracker loi={makeLoi({ highlightLegalTerms: false })} />,
      );
      expect(queryByText(/Legal view \(filtered\)/)).toBeNull();
    });
  });

  // ── F. Source-level static invariants ─────────────────────────────────────
  describe('F. Source-level invariants', () => {
    // Vitest runs with cwd = prototype/, so resolve the source from the package root.
    const source = readFileSync(
      resolve(process.cwd(), 'src/features/loi/LOITracker.tsx'),
      'utf-8',
    );

    it('imports its chrome from @rede/design-system', () => {
      expect(source).toMatch(/from '@rede\/design-system'/);
    });

    it('references each required DS primitive by name', () => {
      for (const name of ['Card', 'Badge', 'Button', 'Table', 'MoneyFigure', 'MetricTile']) {
        expect(source, name).toMatch(new RegExp(`\\b${name}\\b`));
      }
    });

    it('contains no hex color literals (excluding &#NNN; HTML char refs)', () => {
      expect(source).not.toMatch(/(?<!&)#[0-9a-fA-F]{3,8}\b/);
    });

    it('contains no rgba() / rgb() literals', () => {
      expect(source).not.toMatch(/rgba?\(/);
    });

    it('contains no numeric fontWeight string literals', () => {
      expect(source).not.toMatch(/fontWeight:\s*['"][0-9]+['"]/);
    });

    it('contains no raw px fontSize string literals', () => {
      expect(source).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
    });

    it('never branches on viewer.role in code (projection is the only gate)', () => {
      // Strip comments first: the doc-comment legitimately *describes* the
      // no-role-branching contract, which is prose, not a code access.
      const codeOnly = source
        .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
        .replace(/\/\/.*$/gm, ''); // line comments
      expect(codeOnly).not.toMatch(/viewer\.role/);
    });
  });

  // ── G. Forward DS-extension sensor (expected failure) ─────────────────────
  describe('G. Forward sensor (expected failure)', () => {
    // Forward sensor: remove it.fails when DS gains a negotiation-event primitive.
    it.fails('negotiation tracker rows wrap in a DS [data-slot="negotiation-event"] primitive', () => {
      const { container } = render(<LOITracker loi={makeLoi()} />);
      expect(container.querySelector('[data-slot="negotiation-event"]')).not.toBeNull();
    });
  });
});
