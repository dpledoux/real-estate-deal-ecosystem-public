// @vitest-environment jsdom
/**
 * ExitStrategy DS-conformance tests (REA-71).
 *
 * Asserts the DS primitive contract (Card / MetricTile), token-only inline
 * styles, the preserved heading role (REA-50), the kept color-mix selected-option
 * background, and source-level no-literal invariants. The strategy selector stays
 * bespoke (no DS RadioGroup in the barrel) — section G seeds the forward sensor.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExitStrategy } from './ExitStrategy';
import { type ExitStrategy as ExitStrategyType } from '@/schemas/AssetManagement';

const strategy: ExitStrategyType = {
  selectedStrategy: 'sale',
  targetExitDate: '2030-12-31T23:59:00Z',
  exitCapRate: 0.045,
  projectedExitPrice: 13_500_000,
  notes: 'Sale at stabilized value. Aligns with SDA base case.',
};

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/am-exit/ExitStrategy.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('ExitStrategy — A: DS primitive presence', () => {
  it('root renders a DS Card with header + content', () => {
    const { container } = render(<ExitStrategy strategy={strategy} />);
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-content"]')).not.toBeNull();
  });

  it('numeric exit metrics render through DS MetricTile', () => {
    const { container } = render(<ExitStrategy strategy={strategy} />);
    const tiles = container.querySelectorAll('[data-slot="metric-tile"]');
    expect(tiles.length).toBeGreaterThanOrEqual(2);
    // MetricTile composes a MoneyFigure for the figure.
    expect(container.querySelector('[data-slot="money-figure"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('ExitStrategy — B: token assertions', () => {
  it('root card uses DS surface + radius + padding tokens (no raw px)', () => {
    const { container } = render(<ExitStrategy strategy={strategy} />);
    const root = container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(root.style.background).toBe('var(--color-surface)');
    expect(root.style.borderRadius).toBe('var(--radius)');
    expect(root.style.padding).toBe('var(--spacing-md)');
    expect(root.style.padding).not.toMatch(/^\d+px$/);
  });

  it('heading uses DS font tokens (no raw px / numeric weight)', () => {
    const { container } = render(<ExitStrategy strategy={strategy} />);
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-base)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
    expect(heading.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('selected strategy option keeps the token-referencing color-mix background', () => {
    const { container } = render(<ExitStrategy strategy={strategy} />);
    // The selected (sale) option carries the color-mix selected background.
    const labels = Array.from(container.querySelectorAll('label'));
    const selected = labels.find((l) =>
      l.style.background.includes('color-mix'),
    ) as HTMLElement;
    expect(selected).toBeTruthy();
    expect(selected.style.background).toBe(
      'color-mix(in srgb, var(--color-accent) 5%, var(--color-surface))',
    );
    expect(selected.style.background).not.toMatch(/#/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('ExitStrategy — D: heading role preserved', () => {
  it('section heading resolves as a level-4 heading (native <h4>)', () => {
    const { getByRole } = render(<ExitStrategy strategy={strategy} />);
    const heading = getByRole('heading', { level: 4 });
    expect(heading.tagName).toBe('H4');
    expect(heading.closest('[data-slot="card-header"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('ExitStrategy — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'CardContent', 'CardHeader', 'MetricTile']) {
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

  it('no bare px fontSize / borderRadius literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
    expect(SRC).not.toMatch(/borderRadius:\s*['"][0-9]+px/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor
// ════════════════════════════════════════════════════════════════════════════

describe('ExitStrategy — G: forward sensor', () => {
  it.fails('strategy selector uses a DS [data-slot="radio-group"] primitive', () => {
    // EXPECTED TO FAIL today: the DS barrel exports no RadioGroup, so the
    // selector stays a bespoke (but tokenized) <input type="radio"> group.
    // Flips green when the DS grows a RadioGroup and the selector migrates onto it.
    const { container } = render(<ExitStrategy strategy={strategy} />);
    expect(container.querySelector('[data-slot="radio-group"]')).not.toBeNull();
  });
});
