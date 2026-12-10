// @vitest-environment jsdom
/**
 * IndicationOfInterest DS-conformance tests (AC3 + REA-78).
 *
 * After REA-78 IndicationOfInterest adopts `@rede/design-system` primitives
 * (Card / Badge / EmptyState). These tests assert the DS primitive contract
 * (data-slot / data-tone / data-variant), the token-only inline styles, the
 * preserved behavioral + projection-gated visibility (AC4), and source-level
 * no-literal invariants (AC2). They prove the component cannot drift off-spec
 * without breaking here. Test files only — no production code is touched.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IndicationOfInterest } from './IndicationOfInterest';
import { type Ioi, type IoiStatus } from '@/schemas/Sourcing';

// ── Status labels mirror (kept in sync with the component) ─────────────────────
const IOI_STATUS_LABELS: Record<IoiStatus, string> = {
  'pending-response': 'Pending Response',
  'accepted': 'Accepted',
  'rejected': 'Rejected',
  'replaced-by-loi': 'Superseded by LOI',
};

// ── Fixtures ──────────────────────────────────────────────────────────────────

let uuidSeed = 0;
const uuid = () =>
  `00000000-0000-4000-8000-${String((uuidSeed += 1)).padStart(12, '0')}`;

function makeIoi(overrides: Partial<Ioi> = {}): Ioi {
  return {
    id: uuid(),
    submittedDate: '2027-01-15T00:00:00.000Z',
    submittedBy: 'Bridgewater Capital',
    submittedByPartyId: uuid(),
    priceIndicated: 12_000_000,
    status: 'pending-response',
    sellerResponse: 'We are reviewing the indication and will respond shortly.',
    responseDate: '2027-01-20T00:00:00.000Z',
    notes: 'All-cash, 30-day close preferred.',
    contingencies: [
      { type: 'Financing', description: 'Subject to debt quote' },
      { type: 'Inspection', description: '21-day physical DD' },
    ],
    ...overrides,
  };
}

const accepted = makeIoi({ status: 'accepted' });
const rejected = makeIoi({ status: 'rejected' });
const pendingResponse = makeIoi({ status: 'pending-response' });
const replacedByLoi = makeIoi({ status: 'replaced-by-loi' });

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence (AC1)
// ════════════════════════════════════════════════════════════════════════════

describe('IndicationOfInterest — A: DS primitive presence', () => {
  it('renders one DS Card per IOI in the list', () => {
    const iois = [accepted, rejected, pendingResponse];
    const { container } = render(
      <IndicationOfInterest iois={iois} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    expect(container.querySelectorAll('[data-slot="card"]').length).toBe(iois.length);
  });

  it('status pill renders a DS Badge (variant=outline)', () => {
    const { container } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.getAttribute('data-variant')).toBe('outline');
  });

  it('empty list renders a DS EmptyState (no Card chrome)', () => {
    const { container } = render(
      <IndicationOfInterest iois={[]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-slot="card"]').length).toBe(0);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Badge tone mapping (AC1)
// ════════════════════════════════════════════════════════════════════════════

describe('IndicationOfInterest — B: badge tone mapping', () => {
  it.each([
    ['accepted', 'success'],
    ['rejected', 'danger'],
    ['pending-response', 'warn'],
  ] as const)('%s status badge carries data-tone=%s', (status, tone) => {
    const { container } = render(
      <IndicationOfInterest
        iois={[makeIoi({ status })]}
        canSeeIoiDetails={false}
        askingPrice={undefined}
      />,
    );
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.getAttribute('data-tone')).toBe(tone);
  });

  it('replaced-by-loi status badge carries NO data-tone (neutral)', () => {
    const { container } = render(
      <IndicationOfInterest
        iois={[replacedByLoi]}
        canSeeIoiDetails={false}
        askingPrice={undefined}
      />,
    );
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.hasAttribute('data-tone')).toBe(false);
  });

  it('badge carries no inline hex color literal', () => {
    const { container } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.style.color).not.toMatch(/#/);
    expect(badge.style.backgroundColor).not.toMatch(/#/);
  });

  it.each([
    'accepted',
    'rejected',
    'pending-response',
    'replaced-by-loi',
  ] as const)('%s badge text equals IOI_STATUS_LABELS[status]', (status) => {
    const { container } = render(
      <IndicationOfInterest
        iois={[makeIoi({ status })]}
        canSeeIoiDetails={false}
        askingPrice={undefined}
      />,
    );
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.textContent).toBe(IOI_STATUS_LABELS[status]);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Token assertions on surviving styled elements (AC2)
// ════════════════════════════════════════════════════════════════════════════

describe('IndicationOfInterest — C: token assertions', () => {
  it('IOI version label uses DS base font-size + bold weight tokens', () => {
    const { getByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const version = getByText('IOI v1') as HTMLElement;
    expect(version.style.fontSize).toBe('var(--font-size-base)');
    expect(version.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(version.style.fontSize).not.toMatch(/^\d+px$/);
    expect(version.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('"Price Indicated" label uses DS 2xs font-size + caps letter-spacing tokens', () => {
    const { getByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const label = getByText('Price Indicated') as HTMLElement;
    expect(label.style.fontSize).toBe('var(--font-size-2xs)');
    expect(label.style.letterSpacing).toBe('var(--letter-spacing-label)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('price value uses DS lg font-size + bold weight tokens', () => {
    const { getByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    // $12,000,000 formatted.
    const price = getByText('$12,000,000') as HTMLElement;
    expect(price.style.fontSize).toBe('var(--font-size-lg)');
    expect(price.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(price.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('"Contingencies" label (details view) uses DS xs font-size + caps letter-spacing tokens', () => {
    const { getByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={true} askingPrice={undefined} />,
    );
    const label = getByText('Contingencies') as HTMLElement;
    expect(label.style.fontSize).toBe('var(--font-size-xs)');
    expect(label.style.letterSpacing).toBe('var(--letter-spacing-caps)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — Behavioral preservation (AC4)
// ════════════════════════════════════════════════════════════════════════════

describe('IndicationOfInterest — D: behavioral preservation', () => {
  it('canSeeIoiDetails=false hides sellerResponse, notes, and Contingencies', () => {
    const { queryByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    expect(queryByText(accepted.sellerResponse!)).toBeNull();
    expect(queryByText(accepted.notes!)).toBeNull();
    expect(queryByText('Contingencies')).toBeNull();
  });

  it('canSeeIoiDetails=true renders sellerResponse, notes, and contingency items', () => {
    const { queryByText, getByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={true} askingPrice={undefined} />,
    );
    expect(queryByText(accepted.sellerResponse!)).not.toBeNull();
    expect(queryByText(accepted.notes!)).not.toBeNull();
    expect(getByText('Contingencies')).toBeTruthy();
    expect(getByText(/Subject to debt quote/)).toBeTruthy();
    expect(getByText(/21-day physical DD/)).toBeTruthy();
  });

  it('price above ask renders a "+" delta in success color token', () => {
    const { getByText } = render(
      <IndicationOfInterest
        iois={[makeIoi({ priceIndicated: 11_000_000 })]}
        canSeeIoiDetails={false}
        askingPrice={10_000_000}
      />,
    );
    const delta = getByText(/vs ask/) as HTMLElement;
    expect(delta.textContent?.trim().startsWith('+')).toBe(true);
    expect(delta.style.color).toBe('var(--color-success)');
  });

  it('price below ask renders a delta in danger color token', () => {
    const { getByText } = render(
      <IndicationOfInterest
        iois={[makeIoi({ priceIndicated: 9_000_000 })]}
        canSeeIoiDetails={false}
        askingPrice={10_000_000}
      />,
    );
    const delta = getByText(/vs ask/) as HTMLElement;
    expect(delta.style.color).toBe('var(--color-danger)');
  });

  it('askingPrice=undefined renders no delta span', () => {
    const { queryByText } = render(
      <IndicationOfInterest iois={[accepted]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    expect(queryByText(/vs ask/)).toBeNull();
  });

  it('rejected status card renders at opacity 0.75', () => {
    const { container } = render(
      <IndicationOfInterest iois={[rejected]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const card = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(card.style.opacity).toBe('0.75');
  });

  it('latest card (last in array) gets the accent border-color token', () => {
    const iois = [makeIoi({ status: 'accepted' }), makeIoi({ status: 'pending-response' })];
    const { container } = render(
      <IndicationOfInterest iois={iois} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    const cards = container.querySelectorAll('[data-slot="card"]');
    const last = cards[cards.length - 1] as HTMLElement;
    expect(last.style.borderColor).toBe('var(--color-accent)');
  });

  it('response turnaround text only appears when responseDate is present', () => {
    // Scope the text search to each render's own container — two renders share
    // document.body, so an unscoped queryByText leaks across them.
    const withResponse = render(
      <IndicationOfInterest
        iois={[makeIoi({ status: 'accepted' })]}
        canSeeIoiDetails={true}
        askingPrice={undefined}
      />,
    );
    expect(withResponse.container.textContent).toMatch(/turnaround/);

    const withoutResponse = render(
      <IndicationOfInterest
        iois={[makeIoi({ status: 'pending-response', responseDate: undefined, sellerResponse: 'Awaiting decision' })]}
        canSeeIoiDetails={true}
        askingPrice={undefined}
      />,
    );
    expect(withoutResponse.container.textContent).not.toMatch(/turnaround/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// E — Source-level static invariants (AC2 + AC4)
// ════════════════════════════════════════════════════════════════════════════
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/loi/IndicationOfInterest.tsx'),
  'utf8',
);

describe('IndicationOfInterest — E: source-level invariants', () => {
  it('imports Card, Badge, EmptyState from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'Badge', 'EmptyState']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('no hex color literals (excluding &#NNN; HTML char refs)', () => {
    const hexColors =
      SRC.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
    expect(hexColors).toEqual([]);
  });

  it('no rgba() literals', () => {
    expect(SRC).not.toMatch(/rgba?\(/);
  });

  it('no numeric fontWeight string literals', () => {
    expect(SRC).not.toMatch(/fontWeight:\s*['"][0-9]+['"]/);
  });

  it('no bare-px fontSize literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
  });

  it('never branches on viewer.role (projection-gated)', () => {
    expect(SRC).not.toMatch(/viewer\.role/);
    expect(SRC).not.toMatch(/\brole\s*===/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward sensor (the MoneyFigure sentinel)
// ════════════════════════════════════════════════════════════════════════════

describe('IndicationOfInterest — G: forward sensor', () => {
  it.fails('(forward sensor) IOI price wraps in DS [data-slot="money-figure"] primitive', () => {
    // EXPECTED TO FAIL today: the IOI price renders as plain formatted text.
    // Flips green when the price migrates onto the DS MoneyFigure primitive.
    const { container } = render(
      <IndicationOfInterest iois={[makeIoi()]} canSeeIoiDetails={false} askingPrice={undefined} />,
    );
    expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
  });
});
