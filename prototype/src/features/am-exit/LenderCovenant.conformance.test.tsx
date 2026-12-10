// @vitest-environment jsdom
/**
 * LenderCovenant DS-conformance tests (REA-75).
 *
 * Asserts the DS primitive contract (Card / Table / Badge / Progress /
 * EmptyState), token-only inline styles, semantic Badge tones (no inline color),
 * the preserved heading role (REA-50), and source-level no-literal invariants.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LenderCovenant } from './LenderCovenant';
import { type CovenantReport } from '@/schemas/AssetManagement';

const reports: CovenantReport[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    period: 'Q1 2027',
    reportedAt: '2027-04-15T10:00:00Z',
    dscr: 1.38,
    ltv: 0.632,
    debtService: 440_400,
    trailingNoi: 607_752,
    status: 'on-track',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    period: 'Q2 2027',
    reportedAt: '2027-07-15T10:00:00Z',
    dscr: 1.42,
    ltv: 0.618,
    debtService: 440_400,
    trailingNoi: 625_368,
    status: 'on-track',
  },
];

const warningReport: CovenantReport = {
  id: '00000000-0000-4000-8000-000000000003',
  period: 'Q3 2027',
  reportedAt: '2027-10-15T10:00:00Z',
  dscr: 1.28,
  ltv: 0.642,
  debtService: 440_400,
  trailingNoi: 560_000,
  status: 'warning',
};

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/am-exit/LenderCovenant.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — A: DS primitive presence', () => {
  it('root renders DS Card + Table + Progress + Badge', () => {
    const { container } = render(<LenderCovenant reports={reports} />);
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="table"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="progress"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });

  it('empty state renders a DS EmptyState', () => {
    const { container } = render(<LenderCovenant reports={[]} />);
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — B: token assertions', () => {
  it('root card uses DS surface + radius + padding tokens (no raw px)', () => {
    const { container } = render(<LenderCovenant reports={reports} />);
    const root = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(root.style.background).toBe('var(--color-surface)');
    expect(root.style.borderRadius).toBe('var(--radius)');
    expect(root.style.padding).toBe('var(--spacing-md)');
    expect(root.style.padding).not.toMatch(/^\d+px$/);
  });

  it('heading uses DS font tokens (no raw px / numeric weight)', () => {
    const { container } = render(<LenderCovenant reports={reports} />);
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-base)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
    expect(heading.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('column headers + data cells use DS spacing tokens (no raw px)', () => {
    const { container } = render(<LenderCovenant reports={reports} />);
    const th = container.querySelector('[data-slot="table-head"]') as HTMLElement;
    expect(th.style.padding).toBe('var(--spacing-xs) var(--spacing-sm)');
    expect(th.style.padding).not.toMatch(/^\d+px/);
    const td = container.querySelector('[data-slot="table-cell"]') as HTMLElement;
    expect(td.style.padding).toBe('var(--spacing-xs) var(--spacing-sm)');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Badge tone not hardcoded color
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — C: badge tones (no inline color)', () => {
  it('on-track status badge carries data-tone="success" and no inline color', () => {
    const { container } = render(<LenderCovenant reports={reports} />);
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    expect(badge.getAttribute('data-tone')).toBe('success');
    expect(badge.style.color).toBe('');
  });

  it('warning status badge carries data-tone="warn"', () => {
    const { container } = render(<LenderCovenant reports={[warningReport]} />);
    const toned = container.querySelector('[data-tone="warn"]');
    expect(toned).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C2 — LTV Progress warn tint uses token utility, not inline color
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — C2: progress warn tint via token class', () => {
  it('near-limit LTV applies the warn token utility class (no inline color)', () => {
    const { container } = render(<LenderCovenant reports={[warningReport]} />);
    const progress = container.querySelector('[data-slot="progress"]') as HTMLElement;
    expect(progress.className).toContain('var(--color-warn)');
    expect(progress.getAttribute('style') ?? '').not.toMatch(/color/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — D: heading role preserved', () => {
  it('section heading resolves as a level-4 heading (native <h4>)', () => {
    const { getByRole } = render(<LenderCovenant reports={reports} />);
    const heading = getByRole('heading', { level: 4 });
    expect(heading.tagName).toBe('H4');
    expect(heading.closest('[data-slot="card-header"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'Table', 'Badge', 'Progress', 'EmptyState', 'BadgeTone']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('maps covenant status to DS tones (on-track→success, warning→warn, default→danger)', () => {
    expect(SRC).toMatch(/'on-track':\s*'success'/);
    expect(SRC).toMatch(/warning:\s*'warn'/);
    expect(SRC).toMatch(/default:\s*'danger'/);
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

  it('no bare px fontSize / borderRadius literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
    expect(SRC).not.toMatch(/borderRadius:\s*['"][0-9]+px/);
  });

  it('gates via the projection only — never branches on viewer.role (AC4)', () => {
    expect(SRC).not.toMatch(/viewer\.role/);
    expect(SRC).not.toMatch(/\brole\b\s*===/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor
// ════════════════════════════════════════════════════════════════════════════

describe('LenderCovenant — G: forward sensor', () => {
  it.fails('status pill wraps in a DS [data-slot="status-pill"] primitive', () => {
    // EXPECTED TO FAIL today: the DS has no StatusPill primitive yet, so the
    // covenant status renders on a plain DS Badge. Flips green when the DS grows
    // a dedicated status-pill variant and the pill migrates onto it.
    const { container } = render(<LenderCovenant reports={reports} />);
    expect(container.querySelector('[data-slot="status-pill"]')).not.toBeNull();
  });
});
