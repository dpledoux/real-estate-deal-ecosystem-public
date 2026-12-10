// @vitest-environment jsdom
/**
 * LPCommitmentLedger DS-conformance tests (REA-59).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * The ledger consumes the design system in TWO ways, and this suite asserts
 * each with the matching technique:
 *
 *  1. DS PRIMITIVES (Card / Badge / MoneyFigure / EmptyState) — these own their
 *     own classes and `data-slot` / `data-tone` attributes. jsdom does not run
 *     CSS, so we assert on the stable contract the primitive ships
 *     (`data-slot`, `data-tone`), NOT on computed style.
 *
 *  2. SOURCE-LEVEL INVARIANTS (static introspection) — we read the component's
 *     SOURCE and assert the load-bearing AC rules directly against the code, so
 *     a regression that reintroduces a hand-rolled helper, a hex literal, a
 *     raw-px token-position, or a viewer-branch fails here regardless of render
 *     path.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR: it asserts the table
 * wraps in a DS `[data-slot="card-content"]` scroll region (a pattern the DS
 * does not yet expose as a primitive). It is EXPECTED to fail today; when the
 * DS grows a scrollable table-surface primitive, it flips green.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LPCommitmentLedger } from './LPCommitmentLedger';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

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

const lpPartyC: Party = {
  id: '44444444-4444-4444-4444-444444444444',
  role: 'lp',
  personName: 'Pat Investor',
  firmName: 'Family Office C',
  email: 'pat@familyofficec.example',
  isCoSponsor: false,
};

const parties = [lpPartyA, lpPartyB, lpPartyC];

function makeCommitment(
  id: string,
  lpPartyId: string,
  amount: number,
  status: CapitalCommitment['status'],
): CapitalCommitment {
  return {
    id,
    dealId: '99999999-9999-9999-9999-999999999999',
    lpPartyId,
    committedAmount: amount,
    status,
    kycStatus: 'passed',
    capitalCalls: [],
    distributions: [],
    k1DocumentIds: [],
  };
}

const commitments: CapitalCommitment[] = [
  makeCommitment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', lpPartyA.id, 1_500_000, 'funded'),
  makeCommitment('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', lpPartyB.id, 1_000_000, 'pitched'),
];

const TARGET = 5_000_000;

// ── 1. DS primitive presence (AC1, jsdom) ─────────────────────────────────────

describe('LPCommitmentLedger — DS primitive conformance (data-slot)', () => {
  it('AC1: sponsor view renders Card + Badge + MoneyFigure slots', () => {
    const { container } = render(
      <LPCommitmentLedger
        commitments={commitments}
        parties={parties}
        targetEquityRaise={TARGET}
        canSeeFullLedger
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
  });

  it('AC1: empty view renders the DS EmptyState slot', () => {
    const { container } = render(
      <LPCommitmentLedger
        commitments={[]}
        parties={parties}
        targetEquityRaise={TARGET}
        canSeeFullLedger
      />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ── 2. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const LEDGER_SRC = readFileSync(
  resolve(process.cwd(), 'src/features/capital-raise/LPCommitmentLedger.tsx'),
  'utf-8',
);

/** Strip block + line comments so source-scans target CODE, not prose. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const LEDGER_CODE = stripComments(LEDGER_SRC);

describe('LPCommitmentLedger — source-level AC invariants', () => {
  // ── AC2: no hex color literals ───────────────────────────────────────────────
  it('AC2: no hex color literals (excluding &#NNN; char refs)', () => {
    expect(/(?<!&)#[0-9a-fA-F]{3,8}\b/.test(LEDGER_SRC)).toBe(false);
  });

  // ── AC2: design-token positions use var() tokens, never raw px ──────────────
  it('AC2: fontSize/padding/gap use tokens, not raw px', () => {
    const offenders: string[] = [];
    for (const prop of ['fontSize', 'padding', 'gap']) {
      const re = new RegExp(`${prop}:\\s*'([^']*)'`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(LEDGER_SRC)) !== null) {
        const value = m[1];
        if (value !== undefined && /\d+px/.test(value)) {
          offenders.push(`${prop}: '${value}'`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  // ── AC5: shared formatters, no local money/percent reimplementations ────────
  it('AC5: uses @/lib/format + MoneyFigure, no local formatters', () => {
    expect(LEDGER_SRC).toMatch(/from '@\/lib\/format'/);
    expect(LEDGER_SRC).toMatch(/\bMoneyFigure\b/);
    expect(LEDGER_SRC).not.toMatch(/function\s+formatMoney\b/);
    expect(LEDGER_SRC).not.toMatch(/function\s+formatPercent\b/);
    expect(LEDGER_SRC).not.toMatch(/function\s+formatUSD\b/);
    expect(LEDGER_SRC).not.toMatch(/function\s+formatPct\b/);
  });

  // ── AC7: leaf component never branches on the viewer ────────────────────────
  it('AC7: no viewer reference (projection-gated)', () => {
    expect(LEDGER_CODE).not.toMatch(/\bviewer\b/);
  });
});

// ── 3. Badge tone conformance (AC4) ───────────────────────────────────────────

const ALLOWED_TONES = new Set([
  'success',
  'danger',
  'info',
  'warn',
  'investor',
  'broker',
  'lender',
  'attorney',
  'title',
  'sponsor',
]);

describe('LPCommitmentLedger — Badge tone conformance (AC4)', () => {
  it('AC4: status cells map funded→success, withdrawn→danger, pitched→warn', () => {
    const toned: CapitalCommitment[] = [
      makeCommitment('a1111111-1111-1111-1111-111111111111', lpPartyA.id, 1_500_000, 'funded'),
      makeCommitment('b2222222-2222-2222-2222-222222222222', lpPartyB.id, 1_000_000, 'withdrawn'),
      makeCommitment('c3333333-3333-3333-3333-333333333333', lpPartyC.id, 750_000, 'pitched'),
    ];
    const { container } = render(
      <LPCommitmentLedger
        commitments={toned}
        parties={parties}
        targetEquityRaise={TARGET}
        canSeeFullLedger
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map((el) =>
      el.getAttribute('data-tone'),
    );
    expect(tones).toContain('success');
    expect(tones).toContain('danger');
    expect(tones).toContain('warn');
    tones.forEach((tone) => expect(ALLOWED_TONES.has(tone ?? '')).toBe(true));
  });
});

// ── 4. Behavioral parity (sponsor vs LP, AC7) ─────────────────────────────────

describe('LPCommitmentLedger — behavioral parity (AC7)', () => {
  it('sponsor view shows LP names + a total row (tfoot)', () => {
    const { container, getByText } = render(
      <LPCommitmentLedger
        commitments={commitments}
        parties={parties}
        targetEquityRaise={TARGET}
        canSeeFullLedger
      />,
    );
    expect(getByText('Lee Investor')).toBeTruthy();
    expect(container.querySelector('tfoot')).not.toBeNull();
  });

  it('LP view shows the aggregate banner and no total row', () => {
    const { container, getByText } = render(
      <LPCommitmentLedger
        commitments={[commitments[0]!]}
        parties={[lpPartyA]}
        targetEquityRaise={TARGET}
        canSeeFullLedger={false}
      />,
    );
    expect(getByText(/Total Raise Progress/i)).toBeTruthy();
    expect(container.querySelector('tfoot')).toBeNull();
  });
});

// ── 5. Forward sensor (seeded failing test) ───────────────────────────────────

describe('LPCommitmentLedger — forward DS-extension sensor', () => {
  it.fails(
    'table is wrapped in a DS card-content scroll region [DS-gap: no scrollable-table primitive yet]',
    () => {
      // EXPECTED TO FAIL today: the table sits directly inside the Card as a raw
      // <table>, with the horizontal-scroll wrapper folded into the Card's
      // `overflow-hidden`. When the DS exposes a scrollable table-surface
      // primitive ([data-slot="card-content"] with overflow), the leaf migrates
      // and this flips green.
      const { container } = render(
        <LPCommitmentLedger
          commitments={commitments}
          parties={parties}
          targetEquityRaise={TARGET}
          canSeeFullLedger
        />,
      );
      expect(container.querySelector('[data-slot="card-content"]')).not.toBeNull();
    },
  );
});
