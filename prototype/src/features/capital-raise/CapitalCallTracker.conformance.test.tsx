// @vitest-environment jsdom
/**
 * CapitalCallTracker DS-conformance tests (REA-62).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * The tracker consumes the design system in TWO ways, asserted with the
 * matching technique:
 *
 *  1. DS PRIMITIVES (Card / Badge / Button / MoneyFigure) — these own their
 *     own `data-slot` / `data-tone` attributes. jsdom does not run CSS, so we
 *     assert the stable contract the primitive ships (`data-slot`, `data-tone`),
 *     NOT computed style.
 *
 *  2. SOURCE-LEVEL INVARIANTS (static introspection) — we read the component's
 *     SOURCE and assert the load-bearing AC rules directly against the code, so
 *     a regression that reintroduces a hand-rolled helper, a hex literal, a
 *     raw-px token-position, or a viewer-branch fails here regardless of render
 *     path.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR: it asserts the modals
 * use a DS Dialog primitive — a pattern @rede/design-system does not yet expose.
 * It is EXPECTED to fail today; when the DS grows a Dialog/Modal primitive, the
 * modals migrate and this flips green (AC6 escalation path).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CapitalCallTracker } from './CapitalCallTracker';
import { type DealCapitalCall } from '@/schemas/DealCapitalCall';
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

const parties = [lpPartyA, lpPartyB];

const DEAL_ID = '99999999-9999-9999-9999-999999999999';
const DUE = '2026-09-01T00:00:00.000Z';
const ISSUED = '2026-06-01T00:00:00.000Z';
const PAID = '2026-08-15T00:00:00.000Z';

function makeCall(
  id: string,
  callNumber: number,
  status: DealCapitalCall['status'],
): DealCapitalCall {
  return {
    id,
    dealId: DEAL_ID,
    callNumber,
    issuedAt: status === 'pending-issue' ? undefined : ISSUED,
    dueDate: DUE,
    amountPerLp: 50_000,
    recipientLpIds: [lpPartyA.id],
    status,
    ...(status === 'paid' ? { paidAt: PAID } : {}),
  };
}

const allStatusCalls: DealCapitalCall[] = [
  makeCall('a1111111-1111-1111-1111-111111111111', 1, 'pending-issue'),
  makeCall('b2222222-2222-2222-2222-222222222222', 2, 'pending'),
  makeCall('c3333333-3333-3333-3333-333333333333', 3, 'paid'),
  makeCall('d4444444-4444-4444-4444-444444444444', 4, 'overdue'),
];

// ── 1. DS primitive presence (AC1, jsdom) ─────────────────────────────────────

describe('CapitalCallTracker — DS primitive conformance (data-slot)', () => {
  it('AC1: sponsor view renders Card + Badge + MoneyFigure slots', () => {
    const { container } = render(
      <CapitalCallTracker
        calls={allStatusCalls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
  });

  it('AC1: modals/actions render DS Button slots (Issue + Pay Now)', () => {
    const sponsor = render(
      <CapitalCallTracker
        calls={allStatusCalls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    // The "+ Issue Capital Call" header action is a DS Button.
    expect(sponsor.container.querySelector('[data-slot="button"]')).not.toBeNull();

    const lp = render(
      <CapitalCallTracker
        calls={[makeCall('e5555555-5555-5555-5555-555555555555', 1, 'pending')]}
        parties={parties}
        canSponsorAct={false}
        canLpAct
      />,
    );
    const buttons = Array.from(
      lp.container.querySelectorAll('[data-slot="button"]'),
    ).map((b) => b.textContent ?? '');
    expect(buttons.some((t) => /Pay Now/i.test(t))).toBe(true);
  });
});

// ── 2. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const TRACKER_SRC = readFileSync(
  resolve(process.cwd(), 'src/features/capital-raise/CapitalCallTracker.tsx'),
  'utf-8',
);

/** Strip block + line comments so source-scans target CODE, not prose. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const TRACKER_CODE = stripComments(TRACKER_SRC);

describe('CapitalCallTracker — source-level AC invariants', () => {
  // ── AC2: no hex color literals ───────────────────────────────────────────────
  it('AC2: no hex color literals (excluding &#NNN; char refs)', () => {
    // The (?<!&) lookbehind + (?!;) lookahead exclude HTML char refs such as
    // `&#10003;` (the "Confirmed" check) which are NOT color literals.
    expect(/(?<!&)#[0-9a-fA-F]{3,8}\b(?!;)/.test(TRACKER_SRC)).toBe(false);
  });

  // ── AC2: rgba() only on the R3-annotated overlay scrim ──────────────────────
  it('AC2: no rgba() except the R3-annotated overlay scrim', () => {
    const lines = TRACKER_SRC.split('\n');
    const offenders: string[] = [];
    lines.forEach((line, i) => {
      if (!line.includes('rgba(')) return;
      const prev = i > 0 ? lines[i - 1] ?? '' : '';
      const annotatedAbove = prev.includes('// R3:');
      const annotatedInline = line.includes('// R3:');
      if (!annotatedAbove && !annotatedInline) {
        offenders.push(`L${i + 1}: ${line.trim()}`);
      }
    });
    expect(offenders).toEqual([]);
  });

  // ── AC2: spacing positions use tokens, not raw px ───────────────────────────
  it('AC2: spacing props (padding/margin/gap/inset) use tokens, not raw px', () => {
    const offenders: string[] = [];
    // Scope to spacing only — minWidth/maxWidth are R3-annotated dimensional
    // geometry and are intentionally excluded.
    for (const prop of ['padding', 'margin', 'gap', 'inset']) {
      const re = new RegExp(`\\b${prop}:\\s*'([^']*)'`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(TRACKER_SRC)) !== null) {
        const value = m[1];
        if (value !== undefined && /\d+px/.test(value)) {
          offenders.push(`${prop}: '${value}'`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  // ── AC5: shared MoneyFigure, no local money/percent reimplementations ───────
  it('AC5: uses MoneyFigure; no local money/percent reimplementations', () => {
    expect(TRACKER_SRC).toMatch(/\bMoneyFigure\b/);
    expect(TRACKER_SRC).not.toMatch(/function\s+formatMoney\b/);
    expect(TRACKER_SRC).not.toMatch(/function\s+formatPercent\b/);
    expect(TRACKER_SRC).not.toMatch(/function\s+formatUSD\b/);
    expect(TRACKER_SRC).not.toMatch(/function\s+formatPct\b/);
  });

  // ── AC7: leaf component never branches on the viewer ────────────────────────
  it('AC7: no viewer reference (projection-gated)', () => {
    expect(TRACKER_CODE).not.toMatch(/\bviewer\b/);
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

describe('CapitalCallTracker — Badge tone conformance (AC4)', () => {
  it('AC4: status badges map to correct DS tones', () => {
    const { container } = render(
      <CapitalCallTracker
        calls={allStatusCalls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map((el) =>
      el.getAttribute('data-tone'),
    );
    expect(tones).toContain('info'); // pending
    expect(tones).toContain('success'); // paid
    expect(tones).toContain('danger'); // overdue
    tones.forEach((tone) => expect(ALLOWED_TONES.has(tone ?? '')).toBe(true));

    // The pending-issue ("Not Issued") row uses Badge variant="outline" with no
    // tone, so it carries a [data-slot="badge"] but no [data-tone].
    const untonedBadges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ).filter((b) => !b.hasAttribute('data-tone'));
    expect(untonedBadges.length).toBeGreaterThan(0);
  });
});

// ── 4. Behavioral parity (sponsor vs LP, AC7) ─────────────────────────────────

describe('CapitalCallTracker — behavioral parity (AC7)', () => {
  it('sponsor view shows Recipients column + Issue Capital Call button', () => {
    const { getByText } = render(
      <CapitalCallTracker
        calls={allStatusCalls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    expect(getByText('Recipients')).toBeTruthy();
    expect(getByText('+ Issue Capital Call')).toBeTruthy();
  });

  it('LP view hides Recipients + Issue button; shows Pay Now on pending', () => {
    const { queryByText, getByText } = render(
      <CapitalCallTracker
        calls={[makeCall('f6666666-6666-6666-6666-666666666666', 1, 'pending')]}
        parties={parties}
        canSponsorAct={false}
        canLpAct
      />,
    );
    expect(queryByText('Recipients')).toBeNull();
    expect(queryByText('+ Issue Capital Call')).toBeNull();
    expect(getByText('Pay Now')).toBeTruthy();
  });

  it('empty state copy differs sponsor vs LP', () => {
    const sponsor = render(
      <CapitalCallTracker calls={[]} parties={parties} canSponsorAct canLpAct={false} />,
    );
    expect(sponsor.getByText(/No capital calls issued yet/i)).toBeTruthy();

    const lp = render(
      <CapitalCallTracker calls={[]} parties={parties} canSponsorAct={false} canLpAct />,
    );
    expect(
      lp.getByText(/No capital calls have been addressed to you yet\./i),
    ).toBeTruthy();
  });
});

// ── 5. Forward sensor (seeded failing test) ───────────────────────────────────

describe('CapitalCallTracker — forward DS-extension sensor', () => {
  it.fails(
    'modals use a DS Dialog primitive [DS-gap: no Dialog/Modal in @rede/design-system]',
    () => {
      // EXPECTED TO FAIL today: IssueCallModal / PayNowModal are raw <div>
      // overlays (role="dialog") because @rede/design-system exposes no Dialog
      // primitive. Per AC6, the gap is filed as its own DS story; when the DS
      // ships a Dialog ([data-slot="dialog"]), the modals migrate and this flips
      // green. We assert against the rendered tree directly.
      const { container } = render(
        <CapitalCallTracker
          calls={allStatusCalls}
          parties={parties}
          canSponsorAct
          canLpAct={false}
        />,
      );
      expect(container.querySelector('[data-slot="dialog"]')).not.toBeNull();
    },
  );
});
