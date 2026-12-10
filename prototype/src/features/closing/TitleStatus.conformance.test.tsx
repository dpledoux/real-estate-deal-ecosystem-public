// @vitest-environment jsdom
/**
 * TitleStatus DS-conformance tests (REA-67).
 *
 * ── Scope ────────────────────────────────────────────────────────────────────
 * ClosingStage.conformance.test.tsx already covers TitleStatus' DS PRIMITIVE
 * contract (data-slot / data-tone), the native-<h3> heading role, and all-leaf
 * source invariants. This file adds the MISSING layer: per-element `el.style.*`
 * inline-style equality checks that prove every design-sensitive position
 * resolves to a `var(--token)` reference (never a raw px / hex / numeric-weight
 * literal), plus TitleStatus-scoped source invariants and a forward DS-extension
 * sensor. No production code change.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TitleStatus } from './TitleStatus';
import {
  type TitleCommitment,
  type TitleExceptionResolvedStatus,
} from '@/schemas/Closing';

// ── Fixtures ──────────────────────────────────────────────────────────────────

let uuidSeed = 0;
const uuid = () =>
  `00000000-0000-4000-8000-${String((uuidSeed += 1)).padStart(12, '0')}`;

function makeException(
  description: string,
  resolvedStatus: TitleExceptionResolvedStatus,
) {
  return { id: uuid(), description, resolvedStatus };
}

const COMMITMENT: TitleCommitment = {
  issuedDate: '2025-01-15T00:00:00.000Z',
  status: 'exceptions-pending',
  exceptions: [
    makeException('Survey boundary discrepancy on east side', 'unresolved'),
    makeException('Existing easement for utility access', 'approved-attorney'),
  ],
};

const CLEAR_COMMITMENT: TitleCommitment = {
  issuedDate: '2025-03-01T00:00:00.000Z',
  status: 'clear',
  exceptions: [],
};

// ════════════════════════════════════════════════════════════════════════════
// A — Per-element inline-style token references
// ════════════════════════════════════════════════════════════════════════════

describe('TitleStatus — A: per-element inline-style tokens', () => {
  it('card header uses DS spacing + border tokens', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    const header = container.querySelector(
      '[data-slot="card-header"]',
    ) as HTMLElement;
    expect(header.style.padding).toBe('var(--spacing-md)');
    expect(header.style.borderBottom).toContain('var(--color-border)');
    expect(header.style.padding).not.toMatch(/^\d+px/);
  });

  it('heading <h3> uses DS font-size + weight + color tokens (no raw px / numeric weight)', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    const h3 = container.querySelector('h3') as HTMLElement;
    expect(h3.style.fontSize).toBe('var(--font-size-md)');
    expect(h3.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(h3.style.color).toBe('var(--color-text)');
    expect(h3.style.fontSize).not.toMatch(/^\d+px$/);
    expect(h3.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('commitment meta strip uses DS gap + padding + surface-2 background tokens', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={CLEAR_COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    const allDivs = Array.from(container.querySelectorAll('div'));
    const metaStrip = allDivs.find(
      (el) => el.style.gap === 'var(--spacing-lg)',
    ) as HTMLElement;
    expect(metaStrip).toBeTruthy();
    expect(metaStrip.style.padding).toContain('var(--spacing-sm)');
    expect(metaStrip.style.padding).toContain('var(--spacing-md)');
    expect(metaStrip.style.background).toBe('var(--color-surface-2)');
    expect(metaStrip.style.padding).not.toMatch(/\d+px/);
  });

  it('metaKey labels use DS caps font tokens (no raw px)', () => {
    const { getByText } = render(
      <TitleStatus
        titleCommitment={CLEAR_COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    const label = getByText('Issued Date') as HTMLElement;
    expect(label.style.fontSize).toBe('var(--font-size-xs)');
    expect(label.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(label.style.letterSpacing).toBe('var(--letter-spacing-caps)');
    expect(label.style.color).toBe('var(--color-text-dim)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('metaVal uses DS base font-size + medium weight + text color tokens', () => {
    const { getByText } = render(
      <TitleStatus
        titleCommitment={CLEAR_COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    // metaVal div is the sibling immediately after the 'Issued Date' label
    const label = getByText('Issued Date') as HTMLElement;
    const val = label.nextElementSibling as HTMLElement;
    expect(val).toBeTruthy();
    expect(val.style.fontSize).toBe('var(--font-size-base)');
    expect(val.style.fontWeight).toBe('var(--font-weight-medium)');
    expect(val.style.color).toBe('var(--color-text)');
    expect(val.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('exception row outer div uses DS border token + surface-2 bg for unresolved status', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    const allDivs = Array.from(container.querySelectorAll('div'));
    const exceptionOuterDiv = allDivs.find(
      (el) =>
        el.style.borderBottom.includes('var(--color-border)') &&
        el.style.background === 'var(--color-surface-2)',
    ) as HTMLElement;
    expect(exceptionOuterDiv).toBeTruthy();
    expect(exceptionOuterDiv.style.borderBottom).toContain('var(--color-border)');
    expect(exceptionOuterDiv.style.background).not.toMatch(/#/);
  });

  it('exception description span uses DS font-size-sm + color-text tokens (no raw px / hex)', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    const descSpan = Array.from(container.querySelectorAll('span')).find(
      (el) => el.textContent === 'Survey boundary discrepancy on east side',
    ) as HTMLElement;
    expect(descSpan).toBeTruthy();
    expect(descSpan.style.fontSize).toBe('var(--font-size-sm)');
    expect(descSpan.style.color).toBe('var(--color-text)');
    expect(descSpan.style.fontSize).not.toMatch(/^\d+px$/);
    expect(descSpan.style.color).not.toMatch(/#/);
  });

  it('expanded "Mark as:" label uses DS 2xs font + semibold + dim color tokens', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={true}
      />,
    );
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    const markAsSpan = Array.from(container.querySelectorAll('span')).find(
      (el) => el.textContent === 'Mark as:',
    ) as HTMLElement;
    expect(markAsSpan).toBeTruthy();
    expect(markAsSpan.style.fontSize).toBe('var(--font-size-2xs)');
    expect(markAsSpan.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(markAsSpan.style.color).toBe('var(--color-text-dim)');
    expect(markAsSpan.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Source-level static invariants (TitleStatus.tsx ONLY)
// ════════════════════════════════════════════════════════════════════════════
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/closing/TitleStatus.tsx'),
  'utf8',
);

describe('TitleStatus — B: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of [
      'Card',
      'CardContent',
      'CardHeader',
      'Badge',
      'Button',
      'EmptyState',
      'BadgeTone',
    ]) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('imports no off-system UI primitives (DS is the only source)', () => {
    expect(SRC).not.toMatch(
      /from\s+'(@\/components\/ui|@radix-ui|@\/ui|shadcn|lucide-react)/,
    );
  });

  it('no hex color literals (excluding &#NNN; HTML char refs)', () => {
    const hexColors =
      SRC.match(
        /(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g,
      ) ?? [];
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

  it('never references the viewer (projection-gated via props, not viewer.role)', () => {
    expect(SRC).not.toMatch(/\bviewer\b/);
  });

  it('EXCEPTION_STATUS_CONFIG tone maps: unresolved→danger, approved-*→info, waived→warn', () => {
    expect(SRC).toMatch(/unresolved:\s*\{[^}]*tone:\s*'danger'/);
    expect(SRC).toMatch(/'approved-attorney':\s*\{[^}]*tone:\s*'info'/);
    expect(SRC).toMatch(/'approved-lender':\s*\{[^}]*tone:\s*'info'/);
    expect(SRC).toMatch(/waived:\s*\{[^}]*tone:\s*'warn'/);
  });

  it('COMMITMENT_STATUS_CONFIG tone maps: issued→info, exceptions-pending→danger, clear→success', () => {
    expect(SRC).toMatch(/issued:\s*\{[^}]*tone:\s*'info'/);
    expect(SRC).toMatch(/'exceptions-pending':\s*\{[^}]*tone:\s*'danger'/);
    expect(SRC).toMatch(/clear:\s*\{[^}]*tone:\s*'success'/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Behavioral parity: projection-gated (driven by props, never viewer.role)
// ════════════════════════════════════════════════════════════════════════════

describe('TitleStatus — C: behavioral parity (projection-gated)', () => {
  it('canUpdateTitle=true → expand exception → 4 DS Buttons, exactly one aria-pressed="true"', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={true}
      />,
    );
    // Click the first (unresolved) exception row to expand its update panel.
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    const buttons = container.querySelectorAll('[data-slot="button"]');
    expect(buttons.length).toBe(4); // ALL_EXCEPTION_STATUSES has 4 entries
    const pressed = Array.from(buttons).filter(
      (b) => b.getAttribute('aria-pressed') === 'true',
    );
    expect(pressed.length).toBe(1);
  });

  it('clicking "Waived" button changes exception badge to warn tone', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={true}
      />,
    );
    const row = container.querySelector('[role="button"]') as HTMLElement;
    fireEvent.click(row);
    const waivedBtn = Array.from(
      container.querySelectorAll('[data-slot="button"]'),
    ).find((b) => /Waived/i.test(b.textContent ?? '')) as HTMLElement;
    expect(waivedBtn).toBeTruthy();
    fireEvent.click(waivedBtn);
    expect(container.querySelector('[data-tone="warn"]')).not.toBeNull();
  });

  it('canUpdateTitle=false → exception rows not interactive, no update Buttons', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    // ExceptionRow sets role="button" only when canUpdate=true
    expect(container.querySelectorAll('[role="button"]').length).toBe(0);
    expect(container.querySelector('[data-slot="button"]')).toBeNull();
  });

  it('titleCommitment=undefined → DS EmptyState, no Card chrome', () => {
    const { getByText, container } = render(
      <TitleStatus
        titleCommitment={undefined}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    expect(getByText(/not visible for your role/i)).toBeTruthy();
    expect(container.querySelector('[data-slot="card-header"]')).toBeNull();
  });

  it('heading resolves as native <h3> via getByRole (role preserved, not dropped by CardTitle)', () => {
    const { getByRole } = render(
      <TitleStatus
        titleCommitment={COMMITMENT}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    const heading = getByRole('heading', { level: 3 });
    expect(heading.tagName).toBe('H3');
    expect(heading.textContent).toBe('Title Status');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — Forward DS-extension sensor (seeded failing test)
// ════════════════════════════════════════════════════════════════════════════

describe('TitleStatus — D: forward DS-extension sensor', () => {
  it.fails(
    'TitleStatus status pill wraps in a DS [data-slot="status-pill"] primitive',
    () => {
      // EXPECTED TO FAIL today: the DS has no StatusPill primitive yet, so status
      // pills are composed inline as DS <Badge> elements. Flips green when the DS
      // grows a dedicated generic status-pill variant and TitleStatus migrates to it.
      const { container } = render(
        <TitleStatus
          titleCommitment={COMMITMENT}
          showFullExceptions={false}
          canUpdateTitle={false}
        />,
      );
      expect(container.querySelector('[data-slot="status-pill"]')).not.toBeNull();
    },
  );
});
