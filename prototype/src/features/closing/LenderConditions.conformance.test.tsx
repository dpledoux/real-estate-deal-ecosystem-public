// @vitest-environment jsdom
/**
 * LenderConditions DS-conformance tests (REA-64).
 *
 * ── Scope ────────────────────────────────────────────────────────────────────
 * ClosingChecklist.conformance.test.tsx already covers LenderConditions' DS
 * PRIMITIVE contract (data-slot / data-tone), the blocking-banner behavior, the
 * native-<h3> heading role, and the all-leaf source invariants. This file adds
 * the MISSING layer: per-element `el.style.*` inline-style equality checks that
 * prove every design-sensitive position resolves to a `var(--token)` reference
 * (never a raw px / hex / numeric-weight literal), plus LenderConditions-scoped
 * source invariants and a forward DS-extension sensor. No production code change.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LenderConditions } from './LenderConditions';
import {
  type LenderCondition,
  type LenderConditionStatus,
} from '@/schemas/Closing';

// ── Fixtures ──────────────────────────────────────────────────────────────────

let uuidSeed = 0;
const uuid = () => `00000000-0000-4000-8000-${String((uuidSeed += 1)).padStart(12, '0')}`;

function makeCondition(
  n: number,
  status: LenderConditionStatus,
  opts?: { evidence?: string; waived?: boolean },
): LenderCondition {
  return {
    id: uuid(),
    conditionNumber: n,
    description: `Condition ${n}`,
    evidence: opts?.evidence ?? 'Some supporting evidence',
    status,
    waived: opts?.waived ?? false,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// A — Per-element inline-style token references
// ════════════════════════════════════════════════════════════════════════════

describe('LenderConditions — A: per-element inline-style tokens', () => {
  it('card header uses DS spacing + border tokens', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    const header = container.querySelector('[data-slot="card-header"]') as HTMLElement;
    expect(header.style.padding).toBe('var(--spacing-md)');
    expect(header.style.borderBottom).toContain('var(--color-border)');
    expect(header.style.padding).not.toMatch(/^\d+px/);
  });

  it('heading <h3> uses DS font-size + weight + color tokens (no raw px / numeric weight)', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    const h3 = container.querySelector('h3') as HTMLElement;
    expect(h3.style.fontSize).toBe('var(--font-size-md)');
    expect(h3.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(h3.style.color).toBe('var(--color-text)');
    expect(h3.style.fontSize).not.toMatch(/^\d+px$/);
    expect(h3.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('count text span uses DS font-size + weight + muted-color tokens', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied'), makeCondition(2, 'outstanding')]}
        canUpdateConditions={false}
      />,
    );
    const header = container.querySelector('[data-slot="card-header"]') as HTMLElement;
    const countSpan = Array.from(header.querySelectorAll('span')).find((el) =>
      /satisfied/i.test(el.textContent ?? ''),
    ) as HTMLElement;
    expect(countSpan).toBeTruthy();
    expect(countSpan.style.fontSize).toBe('var(--font-size-sm)');
    expect(countSpan.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(countSpan.style.color).toBe('var(--color-text-muted)');
  });

  it('blocking banner uses DS danger color + font tokens (color-mix bg, no hex)', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding')]}
        canUpdateConditions={false}
      />,
    );
    const banner = container.querySelector('[role="alert"]') as HTMLElement;
    expect(banner.style.color).toBe('var(--color-danger)');
    expect(banner.style.fontSize).toBe('var(--font-size-sm)');
    expect(banner.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(banner.style.background).toContain('var(--color-danger)');
    expect(banner.style.color).not.toMatch(/#/);
  });

  it('column-header spans use DS caps font tokens (no raw px)', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    // The 3 column headers (#, Condition, Status) live in the surface-2 grid row.
    const colHeader = Array.from(container.querySelectorAll('span')).find(
      (el) => (el.textContent ?? '') === '#',
    ) as HTMLElement;
    expect(colHeader).toBeTruthy();
    expect(colHeader.style.fontSize).toBe('var(--font-size-xs)');
    expect(colHeader.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(colHeader.style.letterSpacing).toBe('var(--letter-spacing-caps)');
    expect(colHeader.style.color).toBe('var(--color-text-dim)');
    expect(colHeader.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('condition-number span uses DS 2xs font + bold weight + dim color tokens', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(7, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    const numSpan = Array.from(container.querySelectorAll('span')).find(
      (el) => (el.textContent ?? '') === '7',
    ) as HTMLElement;
    expect(numSpan).toBeTruthy();
    expect(numSpan.style.fontSize).toBe('var(--font-size-2xs)');
    expect(numSpan.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(numSpan.style.color).toBe('var(--color-text-dim)');
  });

  it('description span uses DS base font-size + text color tokens', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    const descSpan = Array.from(container.querySelectorAll('span')).find(
      (el) => (el.textContent ?? '') === 'Condition 1',
    ) as HTMLElement;
    expect(descSpan).toBeTruthy();
    expect(descSpan.style.fontSize).toBe('var(--font-size-base)');
    expect(descSpan.style.color).toBe('var(--color-text)');
  });

  it('expanded evidence <p> uses DS font-size-sm + muted color tokens', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding', { evidence: 'Appraisal on file' })]}
        canUpdateConditions={false}
      />,
    );
    // Row is interactive because it has evidence; click to expand.
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    const p = container.querySelector('p') as HTMLElement;
    expect(p).toBeTruthy();
    expect(p.style.fontSize).toBe('var(--font-size-sm)');
    expect(p.style.color).toBe('var(--color-text-muted)');
  });

  it('expanded detail container padding uses DS spacing/space tokens (no raw px)', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding', { evidence: 'Appraisal on file' })]}
        canUpdateConditions={false}
      />,
    );
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    // The expanded detail div is the <p>'s parent.
    const detail = container.querySelector('p')!.parentElement as HTMLElement;
    expect(detail.style.padding).toContain('var(--space-10)');
    expect(detail.style.padding).toContain('var(--spacing-');
    expect(detail.style.padding).not.toMatch(/\d+px/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Source-level static invariants (LenderConditions.tsx ONLY)
// ════════════════════════════════════════════════════════════════════════════
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/closing/LenderConditions.tsx'),
  'utf8',
);

describe('LenderConditions — B: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Card', 'CardContent', 'CardHeader', 'Badge', 'Button', 'EmptyState', 'BadgeTone']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('imports no off-system UI primitives (DS is the only source)', () => {
    expect(SRC).not.toMatch(
      /from\s+'(@\/components\/ui|@radix-ui|@\/ui|shadcn|lucide-react)/,
    );
  });

  it('no hex color literals (excluding &#NNN; HTML char refs)', () => {
    // `(?<!&)` excludes HTML char refs like `&#9888;` (the ⚠ glyph): the `#`
    // there is immediately preceded by `&`, so it is not a CSS hex literal.
    const hexColors =
      SRC.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
    expect(hexColors).toEqual([]);
  });

  it('no rgba() literals', () => {
    expect(SRC).not.toMatch(/rgba?\(/);
  });

  it('no numeric fontWeight literals (weights come from --font-weight-* tokens)', () => {
    const numericWeights = SRC.match(/fontWeight:\s*\d+/g) ?? [];
    expect(numericWeights).toEqual([]);
  });

  it('no raw px in fontSize / letterSpacing positions', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
    expect(SRC).not.toMatch(/letterSpacing:\s*['"][^'"]*\d+px/);
  });

  it('never references the viewer (projection-gated)', () => {
    expect(SRC).not.toMatch(/\bviewer\b/);
  });

  it('STATUS_CONFIG maps outstanding→danger, satisfied→success, waived→warn', () => {
    expect(SRC).toMatch(/outstanding:\s*\{[^}]*tone:\s*'danger'/);
    expect(SRC).toMatch(/satisfied:\s*\{[^}]*tone:\s*'success'/);
    expect(SRC).toMatch(/waived:\s*\{[^}]*tone:\s*'warn'/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Behavioral parity: projection-gated edit affordance (AC4)
// ════════════════════════════════════════════════════════════════════════════
//
// AC4 requires the role-gated behavior — driven ONLY by props, never viewer.role:
//   lender   → canUpdateConditions=true  → full list + DS Button update affordance
//   sponsor/attorney → canUpdateConditions=false → read-only list, NO update Buttons
//   title/broker     → conditions=[]     → DS EmptyState (no-access)
// Existing suites cover the empty/read-only chrome; these close the editable branch.

describe('LenderConditions — C: behavioral parity (projection-gated)', () => {
  it('lender (canUpdateConditions=true) sees DS Button update affordances on expand', () => {
    const { container, getByText } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding')]}
        canUpdateConditions={true}
      />,
    );
    // Row is interactive (canUpdate || evidence); expand it to reveal the controls.
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);

    // "Update:" label + a DS <Button> (data-slot) per status appear.
    expect(getByText('Update:')).toBeTruthy();
    const updateButtons = container.querySelectorAll('[data-slot="button"]');
    expect(updateButtons.length).toBe(3); // outstanding / satisfied / waived

    // The active status carries aria-pressed=true (live affordance, not static text).
    const pressed = Array.from(updateButtons).filter(
      (b) => b.getAttribute('aria-pressed') === 'true',
    );
    expect(pressed.length).toBe(1);
  });

  it('clicking an update Button changes the rendered status badge tone (state mutates)', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding')]}
        canUpdateConditions={true}
      />,
    );
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    // Before: status badge is danger (outstanding).
    expect(container.querySelector('[data-tone="danger"]')).not.toBeNull();
    // Click the "Satisfied" update button.
    const satisfiedBtn = Array.from(
      container.querySelectorAll('[data-slot="button"]'),
    ).find((b) => /Satisfied/.test(b.textContent ?? '')) as HTMLElement;
    fireEvent.click(satisfiedBtn);
    // After: a success-tone badge is now present.
    expect(container.querySelector('[data-tone="success"]')).not.toBeNull();
  });

  it('sponsor/attorney (canUpdateConditions=false) get a read-only list with NO update Buttons', () => {
    const { container, queryByText } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding', { evidence: 'Appraisal on file' })]}
        canUpdateConditions={false}
      />,
    );
    // Row is still interactive (has evidence) — expand it.
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    // Evidence shows, but the "Update:" affordance + Buttons do NOT.
    expect(queryByText('Update:')).toBeNull();
    expect(container.querySelector('[data-slot="button"]')).toBeNull();
  });

  it('title/broker (conditions=[]) get a DS EmptyState, never an error', () => {
    const { container, getByText } = render(
      <LenderConditions conditions={[]} canUpdateConditions={false} />,
    );
    expect(
      getByText(/not visible for your role/i),
    ).toBeTruthy();
    // EmptyState is a DS primitive; no Card chrome / update Buttons leak through.
    expect(container.querySelector('[data-slot="button"]')).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — Forward DS-extension sensor (seeded failing test)
// ════════════════════════════════════════════════════════════════════════════

describe('LenderConditions — D: forward DS-extension sensor', () => {
  it.fails(
    'LenderConditions status pill wraps in a DS [data-slot="status-pill"] primitive',
    () => {
      // EXPECTED TO FAIL today: the DS has no StatusPill primitive yet, so the
      // status pill is composed inline as <span aria-hidden> glyph + DS <Badge>.
      // Flips green when the DS grows a dedicated status-pill variant and the
      // pill migrates onto it.
      const { container } = render(
        <LenderConditions
          conditions={[makeCondition(1, 'outstanding')]}
          canUpdateConditions={false}
        />,
      );
      expect(container.querySelector('[data-slot="status-pill"]')).not.toBeNull();
    },
  );
});
