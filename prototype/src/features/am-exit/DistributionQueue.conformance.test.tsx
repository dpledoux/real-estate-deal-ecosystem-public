// @vitest-environment jsdom
/**
 * DistributionQueue DS-conformance tests (REA-71).
 *
 * Asserts the DS primitive contract (Card / Table / Badge / EmptyState),
 * token-only inline styles, semantic Badge tones (no inline color), the preserved
 * heading role (REA-50), and source-level no-literal invariants.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DistributionQueue } from './DistributionQueue';
import { type Distribution } from '@/schemas/AssetManagement';

const paidDistributions: Distribution[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    period: 'Q1 2028',
    distributionDate: '2028-04-01T09:00:00Z',
    amountPerLp: 15_000,
    totalAmount: 75_000,
    status: 'paid',
    notes: 'Q1 2028 preferred return distribution',
  },
];

const projectedDistribution: Distribution = {
  id: '00000000-0000-4000-8000-000000000002',
  period: 'Q1 2029',
  distributionDate: '2029-04-01T09:00:00Z',
  amountPerLp: 15_000,
  totalAmount: 75_000,
  status: 'projected',
};

const approvedDistribution: Distribution = {
  id: '00000000-0000-4000-8000-000000000003',
  period: 'Q4 2028',
  distributionDate: '2028-12-31T09:00:00Z',
  amountPerLp: 15_000,
  totalAmount: 75_000,
  status: 'approved',
};

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/am-exit/DistributionQueue.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — A: DS primitive presence', () => {
  it('root renders DS Card + Table + Badge', () => {
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });

  it('empty state renders a DS EmptyState', () => {
    const { container } = render(<DistributionQueue distributions={[]} />);
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — B: token assertions', () => {
  it('root card uses DS surface + radius + padding tokens (no raw px)', () => {
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    const root = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(root.style.background).toBe('var(--color-surface)');
    expect(root.style.borderRadius).toBe('var(--radius)');
    expect(root.style.padding).toBe('var(--spacing-md)');
    expect(root.style.padding).not.toMatch(/^\d+px$/);
  });

  it('heading uses DS font tokens (no raw px / numeric weight)', () => {
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-base)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
    expect(heading.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('summary value + table cells use DS tokens (no numeric weight / raw px)', () => {
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    const td = container.querySelector('[data-slot="table-cell"]') as HTMLElement;
    expect(td.style.padding).toBe('var(--spacing-xs) var(--spacing-sm)');
    expect(td.style.padding).not.toMatch(/^\d+px/);
    // The "Per LP" cell uses the bold token weight, not a numeric literal.
    const perLpCell = Array.from(container.querySelectorAll('[data-slot="table-cell"]')).find(
      (el) => /\$15,000/.test(el.textContent ?? ''),
    ) as HTMLElement;
    expect(perLpCell.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(perLpCell.style.fontWeight).not.toMatch(/^\d+$/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Badge tone not hardcoded color
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — C: badge tones (no inline color)', () => {
  it('paid status badge carries data-tone="success" and no inline color', () => {
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.getAttribute('data-tone')).toBe('success');
    expect(badge.style.color).toBe('');
  });

  it('projected status badge carries data-tone="info"', () => {
    const { container } = render(<DistributionQueue distributions={[projectedDistribution]} />);
    expect(container.querySelector('[data-tone="info"]')).not.toBeNull();
  });

  it('approved status badge carries data-tone="warn"', () => {
    const { container } = render(<DistributionQueue distributions={[approvedDistribution]} />);
    expect(container.querySelector('[data-tone="warn"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — D: heading role preserved', () => {
  it('section heading resolves as a level-4 heading (native <h4>)', () => {
    const { getByRole } = render(<DistributionQueue distributions={paidDistributions} />);
    const heading = getByRole('heading', { level: 4 });
    expect(heading.tagName).toBe('H4');
    expect(heading.closest('[data-slot="card-header"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'Table', 'Badge', 'EmptyState', 'BadgeTone']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('maps distribution status to DS tones (paid→success, approved→warn, projected→info)', () => {
    expect(SRC).toMatch(/paid:\s*'success'/);
    expect(SRC).toMatch(/approved:\s*'warn'/);
    expect(SRC).toMatch(/projected:\s*'info'/);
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
    expect(SRC).not.toMatch(/minWidth:\s*['"]\d+px/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor
// ════════════════════════════════════════════════════════════════════════════

describe('DistributionQueue — G: forward sensor', () => {
  it.fails('status pill wraps in a DS [data-slot="status-pill"] primitive', () => {
    // EXPECTED TO FAIL today: DS StatusPill exists but is keyed to DealStatus,
    // not DistributionStatus. Flips green once StatusPill is extended to cover
    // projected/approved/paid and DistributionQueue migrates onto it.
    const { container } = render(<DistributionQueue distributions={paidDistributions} />);
    expect(container.querySelector('[data-slot="status-pill"]')).not.toBeNull();
  });
});
