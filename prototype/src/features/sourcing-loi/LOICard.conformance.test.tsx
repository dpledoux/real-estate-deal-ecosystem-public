// @vitest-environment jsdom
/**
 * LOICard DS-conformance tests (REA-72).
 *
 * LOICard renders the LOI key-terms surface (a DS Card chrome + a DS Badge for
 * the status pill) with a hand-rolled BadgeTrail and key-terms table whose
 * residual inline styles must reference DS typography tokens, never literals.
 *
 * jsdom does NOT resolve CSS custom properties, so DS primitives are checked on
 * their stable `data-slot` / `data-variant` / `data-tone` attribute contract,
 * and inline-style survivors on their `var(--token)` reference (not computed
 * cascade). A source-level introspection block backstops the render assertions:
 * it fails if any token position regresses to a hex / numeric fontWeight /
 * raw-px fontSize literal, or if the component re-introduces viewer.role
 * branching.
 *
 * ARIA preservation (AC4, REA-50 guard): the section title must remain a native
 * <h4> so its heading role survives the DS Card swap.
 *
 * Section F seeds the single forward sensor: the BadgeTrail steps are
 * hand-rolled because the DS has no stepper primitive yet — that one it.fails
 * flips green the day a DS Stepper pattern lands.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LOICard } from './LOICard';
import { type LoiProjectedView } from '@/lib/projectDealForLoi';
import { type LoiStatus } from '@/schemas/Sourcing';

// ── Local fixture (all conditional branches present) ───────────────────────────

function makeLoi(overrides: Partial<LoiProjectedView> = {}): LoiProjectedView {
  return {
    status: 'signed',
    signedDate: '2026-03-15T00:00:00.000Z',
    expirationDate: '2026-06-15T00:00:00.000Z',
    purchasePrice: 40_000_000,
    contingencies: [
      {
        type: 'financing',
        description: 'Financing contingency',
        daysToRemove: 45,
        status: 'pending',
        isLegalTerm: false,
        isFinancingTerm: true,
      },
      {
        type: 'inspection',
        description: 'Inspection contingency',
        daysToRemove: 30,
        status: 'pending',
        isLegalTerm: false,
        isFinancingTerm: false,
      },
    ],
    emd: 500_000,
    emdStatus: 'deposited',
    closingDateTarget: '2026-07-01T00:00:00.000Z',
    sellerCarryback: undefined,
    assumptions: undefined,
    versions: undefined,
    negotiationTrack: undefined,
    canDownload: true,
    highlightLegalTerms: false,
    ...overrides,
  };
}

const ALL_STATUSES: LoiStatus[] = ['draft', 'negotiating', 'signed', 'expired', 'voided'];

const STATUS_LABELS: Record<LoiStatus, string> = {
  draft: 'Draft',
  negotiating: 'Sent',
  signed: 'Signed',
  expired: 'Expired',
  voided: 'Voided',
};

describe('LOICard — DS conformance (REA-72)', () => {
  // Each test renders its own DOM; clean up between so query helpers never see
  // a sibling render's nodes.
  afterEach(() => cleanup());

  // ── A. DS primitive contracts (AC1) ───────────────────────────────────────
  describe('A. DS primitive contracts (AC1)', () => {
    it('renders a DS Card surface', () => {
      const { container } = render(<LOICard loi={makeLoi()} />);
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    });

    it('renders a DS Badge for the status pill (variant=outline)', () => {
      const { container } = render(<LOICard loi={makeLoi()} />);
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
    ] as const)('status %s maps to DS Badge tone %s', (status, tone) => {
      const { container } = render(<LOICard loi={makeLoi({ status })} />);
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.getAttribute('data-tone')).toBe(tone);
    });
  });

  // ── B. Heading role preserved (AC4, REA-50 guard) ─────────────────────────
  describe('B. Heading role preserved (AC4)', () => {
    it('section title resolves as a native level-4 heading', () => {
      const { getByRole } = render(<LOICard loi={makeLoi()} />);
      const heading = getByRole('heading', { level: 4 });
      expect(heading).toBeDefined();
      expect(heading.tagName).toBe('H4');
      expect(heading.textContent).toContain('Letter of Intent');
    });
  });

  // ── C. Inline-survivor token assertions (AC2) ─────────────────────────────
  describe('C. Inline-survivor token assertions (AC2)', () => {
    it('section <h4> uses font-size-base + font-weight-semibold tokens (no literals)', () => {
      const { getByRole } = render(<LOICard loi={makeLoi()} />);
      const h4 = getByRole('heading', { level: 4 });
      expect(h4.style.fontSize).toBe('var(--font-size-base)');
      expect(h4.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(h4.style.fontSize).not.toMatch(/^\d+px$/);
      expect(h4.style.fontWeight).not.toMatch(/^\d+$/);
    });

    it('a column header uses the font-size-xs token (no raw px)', () => {
      const { getByText } = render(<LOICard loi={makeLoi()} />);
      const colHeader = getByText('Key Terms');
      expect(colHeader.style.fontSize).toBe('var(--font-size-xs)');
      expect(colHeader.style.fontSize).not.toMatch(/^\d+px$/);
    });

    it('a term label uses font-size-sm + font-weight-medium tokens', () => {
      const { getByText } = render(<LOICard loi={makeLoi()} />);
      const termLabel = getByText('Offer Price');
      expect(termLabel.style.fontSize).toBe('var(--font-size-sm)');
      expect(termLabel.style.fontWeight).toBe('var(--font-weight-medium)');
      expect(termLabel.style.fontSize).not.toMatch(/^\d+px$/);
      expect(termLabel.style.fontWeight).not.toMatch(/^\d+$/);
    });

    it('a term value uses font-size-base + font-weight-semibold tokens', () => {
      const { getByText } = render(<LOICard loi={makeLoi({ purchasePrice: 40_000_000 })} />);
      // "$40,000,000" is the Offer Price term value.
      const termValue = getByText('$40,000,000');
      expect(termValue.style.fontSize).toBe('var(--font-size-base)');
      expect(termValue.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(termValue.style.fontSize).not.toMatch(/^\d+px$/);
      expect(termValue.style.fontWeight).not.toMatch(/^\d+$/);
    });

    it('the DS Badge carries no inline hex color or background', () => {
      const { container } = render(<LOICard loi={makeLoi()} />);
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.style.color).not.toMatch(/^#/);
      expect(badge.style.backgroundColor).not.toMatch(/^#/);
    });
  });

  // ── D. Behavioral preservation (AC5) ──────────────────────────────────────
  describe('D. Behavioral preservation (AC5)', () => {
    it.each(ALL_STATUSES)('status %s renders its status label in the badge', (status) => {
      // The label also appears in the BadgeTrail steps, so scope to the status
      // pill (the DS Badge) to assert the pill itself carries the right label.
      const { container } = render(<LOICard loi={makeLoi({ status })} />);
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.textContent).toBe(STATUS_LABELS[status]);
    });

    it('signed + signedDate renders the signed-date note', () => {
      const { getByText } = render(
        <LOICard loi={makeLoi({ status: 'signed', signedDate: '2026-03-15T00:00:00.000Z' })} />,
      );
      expect(getByText(/^Signed /)).toBeTruthy();
    });

    it('signed without signedDate renders no signed-date note', () => {
      const { queryByText } = render(
        <LOICard loi={makeLoi({ status: 'signed', signedDate: undefined })} />,
      );
      expect(queryByText(/^Signed /)).toBeNull();
    });

    it('closingDateTarget present renders the Target Close row', () => {
      const { getByText } = render(
        <LOICard loi={makeLoi({ closingDateTarget: '2026-07-01T00:00:00.000Z' })} />,
      );
      expect(getByText('Target Close')).toBeTruthy();
    });

    it('closingDateTarget absent → Target Close row is null', () => {
      const { queryByText } = render(
        <LOICard loi={makeLoi({ closingDateTarget: undefined })} />,
      );
      expect(queryByText('Target Close')).toBeNull();
    });

    it('emdStatus present renders the EMD Status row', () => {
      const { getByText } = render(<LOICard loi={makeLoi({ emdStatus: 'deposited' })} />);
      expect(getByText('EMD Status')).toBeTruthy();
    });

    it('emdStatus absent → EMD Status row is null', () => {
      const { queryByText } = render(
        <LOICard loi={makeLoi({ emdStatus: undefined as unknown as LoiProjectedView['emdStatus'] })} />,
      );
      expect(queryByText('EMD Status')).toBeNull();
    });

    it('contingencies present render the Contingency Period row', () => {
      const { getByText } = render(<LOICard loi={makeLoi()} />);
      expect(getByText('Contingency Period')).toBeTruthy();
    });

    it('contingencies empty → Contingency Period row is null', () => {
      const { queryByText } = render(<LOICard loi={makeLoi({ contingencies: [] })} />);
      expect(queryByText('Contingency Period')).toBeNull();
    });

    it('always renders the Offer Price and EMD rows', () => {
      const { getByText } = render(<LOICard loi={makeLoi()} />);
      expect(getByText('Offer Price')).toBeTruthy();
      expect(getByText('EMD')).toBeTruthy();
    });
  });

  // ── E. Source-level invariants (AC2) ──────────────────────────────────────
  describe('E. Source-level invariants (AC2)', () => {
    // Vitest runs with cwd = prototype/, so resolve the source from the package root.
    const source = readFileSync(
      resolve(process.cwd(), 'src/features/sourcing-loi/LOICard.tsx'),
      'utf-8',
    );

    it('imports its chrome from @rede/design-system', () => {
      expect(source).toMatch(/from '@rede\/design-system'/);
    });

    it('contains no hex color literals', () => {
      // A real hex color literal is a `#` NOT preceded by `&` (excludes HTML
      // numeric character entities like the check-mark glyph &#10003;).
      expect(source).not.toMatch(/(?<!&)#[0-9a-fA-F]{3,8}\b/);
    });

    it('every fontWeight is a var(--…) reference, never a numeric literal', () => {
      expect(source).not.toMatch(/fontWeight:\s*[0-9]/);
    });

    it('contains no raw px fontSize string literals', () => {
      expect(source).not.toMatch(/fontSize:\s*'\d+px'/);
    });

    it('never branches on viewer.role in code (projection is the only gate)', () => {
      // Strip comments first: the file's doc-comment legitimately *describes*
      // the no-role-branching contract ("never branches on viewer.role"), which
      // is prose, not a code access. Any surviving `viewer.role` is real code.
      const codeOnly = source
        .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
        .replace(/\/\/.*$/gm, ''); // line comments
      expect(codeOnly).not.toMatch(/viewer\.role/);
    });
  });

  // ── F. Forward sensor (expected failure) ──────────────────────────────────
  describe('F. Forward sensor (expected failure)', () => {
    // EXACTLY ONE it.fails — flips green when a DS Stepper primitive lands and
    // the hand-rolled BadgeTrail steps are wrapped in [data-slot="stepper"].
    // pending DS Stepper primitive
    it.fails('(AC6-seed) BadgeTrail steps wrapped in DS stepper primitive once DS ships one', () => {
      const { container } = render(<LOICard loi={makeLoi()} />);
      expect(container.querySelector('[data-slot="stepper"]')).not.toBeNull();
    });
  });
});
