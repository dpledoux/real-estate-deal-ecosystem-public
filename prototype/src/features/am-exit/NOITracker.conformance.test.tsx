// @vitest-environment jsdom
/**
 * NOITracker DS-conformance tests (AC3 + REA-71).
 *
 * After REA-71 NOITracker adopts `@rede/design-system` primitives (Card / Table
 * / EmptyState). These tests assert the DS primitive contract (data-slot), the
 * token-only inline styles, the preserved heading role (REA-50), and source-level
 * no-literal invariants. They prove the component cannot drift off-spec without
 * breaking here.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NOITracker } from './NOITracker';
import { type NOIRecord } from '@/schemas/AssetManagement';

const records: NOIRecord[] = [
  { month: '2027-01', budgetNoi: 41_667, actualNoi: 40_200, variancePct: -0.035 },
  { month: '2027-06', budgetNoi: 43_333, actualNoi: 45_600, variancePct:  0.052 },
  { month: '2027-12', budgetNoi: 48_333, actualNoi: 50_100, variancePct:  0.037 },
];

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/am-exit/NOITracker.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — A: DS primitive presence', () => {
  it('root renders a DS Card + Table', () => {
    const { container } = render(<NOITracker records={records} />);
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table-footer"]')).not.toBeNull();
  });

  it('empty state renders a DS EmptyState (no raw <p>)', () => {
    const { container } = render(<NOITracker records={[]} />);
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — B: token assertions', () => {
  it('root card uses DS surface + radius + spacing tokens (no raw px)', () => {
    const { container } = render(<NOITracker records={records} />);
    const root = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(root.style.background).toBe('var(--color-surface)');
    expect(root.style.borderRadius).toBe('var(--radius)');
    expect(root.style.padding).toBe('var(--spacing-md)');
    expect(root.style.padding).not.toMatch(/^\d+px$/);
  });

  it('section title uses DS font-size + weight + letter-spacing tokens', () => {
    const { container } = render(<NOITracker records={records} />);
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-base)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(heading.style.letterSpacing).toBe('var(--letter-spacing-label)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('column headers + data cells use DS spacing tokens (no raw px)', () => {
    const { container } = render(<NOITracker records={records} />);
    const th = container.querySelector('[data-slot="table-head"]') as HTMLElement;
    expect(th.style.fontSize).toBe('var(--font-size-xs)');
    expect(th.style.padding).toBe('var(--spacing-xs) var(--spacing-sm)');
    expect(th.style.padding).not.toMatch(/^\d+px/);
    const td = container.querySelector('[data-slot="table-cell"]') as HTMLElement;
    expect(td.style.padding).toBe('var(--spacing-xs) var(--spacing-sm)');
    expect(td.style.color).toBe('var(--color-text)');
  });

  it('total footer cell uses DS font-weight-bold token (no numeric weight)', () => {
    const { container } = render(<NOITracker records={records} />);
    const tfoot = container.querySelector('[data-slot="table-footer"]') as HTMLElement;
    const totalCell = tfoot.querySelector('[data-slot="table-cell"]') as HTMLElement;
    expect(totalCell.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(totalCell.style.fontWeight).not.toMatch(/^\d+$/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Semantic color tokens (variance is not hardcoded hex)
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — C: semantic color tokens', () => {
  it('negative variance cell uses danger color token (no hex)', () => {
    const neg: NOIRecord[] = [
      { month: '2027-01', budgetNoi: 41_667, actualNoi: 40_200, variancePct: -0.035 },
    ];
    const { container } = render(<NOITracker records={neg} />);
    const varianceTd = container.querySelector(
      '[data-slot="table-body"] [data-slot="table-row"] [data-slot="table-cell"]:last-child',
    ) as HTMLElement;
    expect(varianceTd.style.color).toBe('var(--color-danger)');
    expect(varianceTd.style.color).not.toMatch(/^#/);
  });

  it('positive variance cell uses success color token', () => {
    const pos: NOIRecord[] = [
      { month: '2027-03', budgetNoi: 42_500, actualNoi: 43_200, variancePct: 0.016 },
    ];
    const { container } = render(<NOITracker records={pos} />);
    const varianceTd = container.querySelector(
      '[data-slot="table-body"] [data-slot="table-row"] [data-slot="table-cell"]:last-child',
    ) as HTMLElement;
    expect(varianceTd.style.color).toBe('var(--color-success)');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — D: heading role preserved', () => {
  it('section heading resolves as a level-4 heading (native <h4>)', () => {
    const { getByRole } = render(<NOITracker records={records} />);
    const heading = getByRole('heading', { level: 4 });
    expect(heading.tagName).toBe('H4');
    expect(heading.getAttribute('data-slot')).toBe('card-title');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'CardContent', 'CardHeader', 'EmptyState', 'Table', 'TableFooter']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('no hex color literals (excluding &#NNN; HTML char refs)', () => {
    const hex = SRC.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
    expect(hex).toEqual([]);
  });

  it('no rgba() literals', () => {
    expect(SRC).not.toMatch(/rgba?\(/);
  });

  it('no numeric fontWeight string literals', () => {
    expect(SRC).not.toMatch(/fontWeight:\s*['"][0-9]+['"]/);
  });

  it('no bare px fontSize / borderRadius / minWidth literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
    expect(SRC).not.toMatch(/borderRadius:\s*['"][0-9]+px/);
    expect(SRC).not.toMatch(/minWidth:\s*['"][0-9]+px/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor
// ════════════════════════════════════════════════════════════════════════════

describe('NOITracker — G: forward sensor', () => {
  it.fails('NOI figures wrap in a DS [data-slot="money-figure"] primitive', () => {
    // EXPECTED TO FAIL today: NOI currency cells render plain formatted text.
    // Flips green when the cells migrate onto the DS MoneyFigure primitive.
    const { container } = render(<NOITracker records={records} />);
    expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
  });
});
