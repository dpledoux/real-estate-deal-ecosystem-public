// @vitest-environment jsdom
/**
 * LOITimeline DS-conformance tests (REA-73).
 *
 * After REA-73 LOITimeline adopts `@rede/design-system` primitives (Card /
 * CardHeader / CardContent). These tests assert the DS primitive contract
 * (data-slot), token-only inline styles, the preserved heading role (REA-50),
 * the intentional shape geometry of the timeline rail, behavior preservation,
 * and source-level no-literal invariants.
 *
 * jsdom does NOT resolve CSS custom properties, so these assertions read the
 * inline `style` contract (e.g. `el.style.color === 'var(--color-success)'`),
 * not the computed cascade.
 *
 * Section E seeds the forward sensor: the milestone rail is hand-rolled SHAPE
 * geometry (borderRadius: 50% nodes + connectors) because the DS has no Timeline
 * primitive yet — a single it.fails flips green the day a DS Timeline lands.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOITimeline } from './LOITimeline';
import { type LoiProjectedView } from '@/lib/projectDealForLoi';

// ── Local fixture ─────────────────────────────────────────────────────────────
// The component's three base events (LOI_TIMELINE_DATES) are all in 2025 → past.
// A far-future closingDateTarget produces a guaranteed "future" dot.

const FUTURE_CLOSING = '2099-12-31T00:00:00Z';

function makeView(overrides: Partial<LoiProjectedView> = {}): LoiProjectedView {
  return {
    status: 'signed',
    signedDate: '2025-10-22T15:00:00Z',
    expirationDate: '2025-10-31T23:59:00Z',
    purchasePrice: 12_500_000,
    contingencies: [],
    emd: 250_000,
    emdStatus: 'pending',
    closingDateTarget: FUTURE_CLOSING,
    sellerCarryback: undefined,
    assumptions: undefined,
    versions: undefined,
    negotiationTrack: undefined,
    canDownload: true,
    highlightLegalTerms: false,
    ...overrides,
  };
}

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/sourcing-loi/LOITimeline.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence + heading role (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('LOITimeline — A: DS primitives + heading role', () => {
  it('root renders DS Card / CardHeader / CardContent', () => {
    const { container } = render(<LOITimeline loi={makeView()} />);
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-content"]')).not.toBeNull();
  });

  it('section heading resolves as a native level-4 <h4> (role preserved)', () => {
    const { getByRole } = render(<LOITimeline loi={makeView()} />);
    const heading = getByRole('heading', { level: 4, name: /LOI Timeline/i });
    expect(heading.tagName).toBe('H4');
    expect(heading.getAttribute('data-slot')).toBe('card-title');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('LOITimeline — B: token assertions', () => {
  it('section title uses font-size / font-weight / letter-spacing tokens', () => {
    const { getByRole } = render(<LOITimeline loi={makeView()} />);
    const title = getByRole('heading', { level: 4, name: /LOI Timeline/i });
    expect(title.style.fontSize).toBe('var(--font-size-base)');
    expect(title.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(title.style.letterSpacing).toBe('var(--letter-spacing-label)');
    // Negative guards — no hardcoded primitives leaked through.
    expect(title.style.fontSize).not.toMatch(/^\d+px$/);
    expect(title.style.fontWeight).not.toMatch(/^\d+$/);
    expect(title.style.letterSpacing).not.toMatch(/^[\d.]+em$/);
  });

  it('past dot uses success token + check glyph uses bg/xs/bold tokens (round shape intentional)', () => {
    const { container } = render(<LOITimeline loi={makeView()} />);
    // The check glyph (✓) only renders on past events.
    const glyph = Array.from(container.querySelectorAll('span')).find(
      (s) => (s.textContent ?? '').includes('✓'),
    ) as HTMLElement;
    expect(glyph).not.toBeUndefined();
    expect(glyph.style.color).toBe('var(--color-bg)');
    expect(glyph.style.fontSize).toBe('var(--font-size-xs)');
    expect(glyph.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(glyph.style.color).not.toMatch(/^#/);

    // Its parent is the round dot node.
    const dot = glyph.parentElement as HTMLElement;
    expect(dot.style.background).toBe('var(--color-success)');
    // borderRadius: '50%' is intentional non-token SHAPE — no DS Timeline yet.
    expect(dot.style.borderRadius).toBe('50%');
    expect(dot.style.background).not.toMatch(/^#/);
  });

  it('future dot uses the accent color token (no hex)', () => {
    const { container } = render(<LOITimeline loi={makeView()} />);
    const dots = Array.from(container.querySelectorAll('div')).filter(
      (d) => (d as HTMLElement).style.borderRadius === '50%',
    ) as HTMLElement[];
    const futureDot = dots.find(
      (d) => d.style.background === 'var(--color-accent)',
    );
    expect(futureDot).not.toBeUndefined();
    expect(futureDot?.style.background).not.toMatch(/^#/);
  });

  it('event label / date / day-of-week use font-size + weight tokens', () => {
    const { getByText, container } = render(<LOITimeline loi={makeView()} />);
    const label = getByText('LOI Circulated to Seller');
    expect(label.style.fontSize).toBe('var(--font-size-base)');
    expect(label.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);

    // The date <p> is the label's next sibling; the day-of-week is a span inside it.
    const dateEl = label.nextElementSibling as HTMLElement;
    expect(dateEl.style.fontSize).toBe('var(--font-size-sm)');

    const dow = dateEl.querySelector('span') as HTMLElement;
    expect(dow.style.fontSize).toBe('var(--font-size-2xs)');

    // Sanity: at least one note paragraph renders.
    expect(container.textContent).toContain('listing broker');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Behavior preserved
// ════════════════════════════════════════════════════════════════════════════

describe('LOITimeline — C: behavior preserved', () => {
  it('renders the LOI Executed event when status=signed + signedDate present', () => {
    // Exact match on the label paragraph: the Offer Expiration NOTE also contains
    // "LOI executed before expiration ...", so a loose /LOI Executed/i is ambiguous.
    const { getByText } = render(<LOITimeline loi={makeView()} />);
    expect(getByText('LOI Executed')).toBeTruthy();
  });

  it('renders the Target Closing Date event when closingDateTarget is set', () => {
    const { getByText } = render(<LOITimeline loi={makeView()} />);
    expect(getByText(/Target Closing Date/i)).toBeTruthy();
  });

  it('renders events in date-sorted order', () => {
    const { container } = render(<LOITimeline loi={makeView()} />);
    const labels = Array.from(container.querySelectorAll('p'))
      .map((p) => p.textContent ?? '')
      .filter((t) =>
        [
          'LOI Circulated to Seller',
          'Seller Response Expected',
          'Offer Expiration',
          'LOI Executed',
          'Target Closing Date',
        ].includes(t),
      );
    // Send (Oct 15) < Response (Oct 20) < Executed (Oct 22) < Expiration (Oct 31)
    // < Target Closing (2099).
    expect(labels).toEqual([
      'LOI Circulated to Seller',
      'Seller Response Expected',
      'LOI Executed',
      'Offer Expiration',
      'Target Closing Date',
    ]);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('LOITimeline — F: source-level invariants', () => {
  it('imports Card / CardHeader / CardContent from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'CardHeader', 'CardContent']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('no hex color literals (excluding &#NNN; HTML char refs)', () => {
    const hex = SRC.match(/(?<!&)#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(hex).toEqual([]);
  });

  it('no rgba() literals', () => {
    expect(SRC).not.toMatch(/rgba?\(/);
  });

  it('no bare-px fontSize string literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
  });

  it('no numeric fontWeight string literals', () => {
    expect(SRC).not.toMatch(/fontWeight:\s*['"][0-9]+['"]/);
  });

  // AC4: role-gating is the projection's job. The component must never branch on
  // viewer.role (or even reference `viewer`) in CODE — it consumes the
  // LoiProjectedView it is handed. The doc-comment that *states* this invariant
  // is allowed; only an actual code reference is a Critical projection bypass, so
  // we strip block/line comments before matching.
  it('never references viewer / viewer.role in code (projection-gated only)', () => {
    const codeOnly = SRC
      .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
      .replace(/\/\/[^\n]*/g, '');      // line comments
    expect(codeOnly).not.toMatch(/\bviewer\b/);
    expect(codeOnly).not.toMatch(/\.role\b/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// E — Forward DS-extension sensor (exactly one it.fails)
// ════════════════════════════════════════════════════════════════════════════

describe('LOITimeline — E: forward sensor', () => {
  it.fails('forward sensor: DS Timeline primitive — remove when @rede/design-system exports Timeline', () => {
    const { container } = render(<LOITimeline loi={makeView()} />);
    expect(container.querySelector('[data-slot="timeline"]')).not.toBeNull();
  });
});
