// @vitest-environment jsdom
/**
 * BlockingItems DS-conformance tests (REA-52).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * BlockingItems consumes the design system in TWO ways, each asserted with the
 * matching technique (jsdom does not run CSS, so primitives are checked on their
 * stable data-attribute contract, inline styles on their CSS-var reference):
 *
 *  1. DS PRIMITIVE (Badge) — the header count-pill and per-task status chip are
 *     now <Badge> instances. The Badge ships `data-slot="badge"` and, for toned
 *     variants, `data-tone`. We assert those attributes (not computed color),
 *     proving the chips cannot drift back to a hand-rolled rgba/border literal.
 *
 *  2. RESIDUAL INLINE-STYLE TYPOGRAPHY — the remaining inline styles (header
 *     title, task title/meta, footer, empty state) must reference DS typography
 *     tokens (var(--font-size-*|--font-weight-*|--letter-spacing-*|--space-*)),
 *     never a raw px / numeric weight literal. The status-icon glyph keeps its
 *     16px sizing as a documented glyph exception.
 *
 * A source-level introspection block backstops the render assertions: it reads
 * the component source and fails if any design-token position regresses to a
 * literal or if the old rgba count-pill backgrounds reappear.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BlockingItems } from './BlockingItems';
import { type Task } from '@/schemas/Task';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const ownerParty: Party = {
  id: '11111111-1111-1111-1111-111111111111',
  role: 'attorney',
  personName: 'Dana Counsel',
  firmName: 'Counsel LLP',
  email: 'dana@counsel.example',
  isCoSponsor: false,
};

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: '22222222-2222-2222-2222-222222222222',
    dealId: '99999999-9999-9999-9999-999999999999',
    stage: 'dd',
    title: 'Review title commitment',
    assigneeRole: 'attorney',
    assigneePartyId: ownerParty.id,
    status: 'blocked',
    dueDate: '2027-01-15T00:00:00.000Z',
    visibility: ['attorney'],
    outputDocumentIds: [],
    ...overrides,
  };
}

const blockedTask = makeTask({ status: 'blocked', title: 'Resolve title exception' });
const inProgressTask = makeTask({
  id: '33333333-3333-3333-3333-333333333333',
  status: 'in-progress',
  title: 'Order survey',
});
const doneTask = makeTask({
  id: '44444444-4444-4444-4444-444444444444',
  status: 'done',
  title: 'Confirm zoning',
});
const todoTask = makeTask({
  id: '55555555-5555-5555-5555-555555555555',
  status: 'todo',
  title: 'Schedule inspection',
});

// ── 1. Badge primitive conformance (header count pill) ────────────────────────

describe('BlockingItems — header count-pill Badge conformance', () => {
  it('renders a danger-tone Badge when items are open', () => {
    const { container } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    const header = container.querySelector('div') as HTMLElement;
    const badge = within(header).getByText('1 open');
    expect(badge.getAttribute('data-slot')).toBe('badge');
    expect(badge.getAttribute('data-tone')).toBe('danger');
    // Never a hand-rolled rgba/hex background literal on the pill.
    expect(badge.style.background.startsWith('rgba')).toBe(false);
    expect(badge.style.background.startsWith('#')).toBe(false);
  });

  it('renders a success-tone "All clear" Badge when all items complete', () => {
    const { getByText } = render(
      <BlockingItems tasks={[doneTask]} parties={[ownerParty]} />,
    );
    const badge = getByText('All clear');
    expect(badge.getAttribute('data-slot')).toBe('badge');
    expect(badge.getAttribute('data-tone')).toBe('success');
  });
});

// ── 2. Badge primitive conformance (per-task status chip) ─────────────────────

describe('BlockingItems — status-chip Badge conformance', () => {
  it('maps each status to the documented Badge tone', () => {
    const { container } = render(
      <BlockingItems
        tasks={[blockedTask, inProgressTask, doneTask, todoTask]}
        parties={[ownerParty]}
      />,
    );
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    // One header pill + four status chips.
    const toneFor = (label: string) =>
      badges.find((b) => b.textContent === label)?.getAttribute('data-tone') ?? null;

    expect(toneFor('Blocked')).toBe('danger');
    expect(toneFor('In progress')).toBe('warn');
    expect(toneFor('Complete')).toBe('success');
    // 'todo' maps to undefined tone → outline-only Badge carries no data-tone.
    expect(toneFor('Not started')).toBeNull();
  });

  it('status chips carry no inline color/border literal (tone owns the surface)', () => {
    const { container } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    const chip = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ).find((b) => b.textContent === 'Blocked') as HTMLElement;
    expect(chip).toBeDefined();
    expect(chip.style.color.startsWith('#')).toBe(false);
    expect(chip.style.borderColor.startsWith('#')).toBe(false);
  });
});

// ── 3. Residual inline-style typography tokens ────────────────────────────────

describe('BlockingItems — inline typography uses DS tokens (no raw px)', () => {
  it('header title uses DS font-size, font-weight, letter-spacing tokens', () => {
    const { getByText } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    const title = getByText('Blocking Items');
    expect(title.style.fontSize).toBe('var(--font-size-sm)');
    expect(title.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(title.style.letterSpacing).toBe('var(--letter-spacing-label)');
    expect(title.style.fontSize).not.toMatch(/^\d+px$/);
    expect(title.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('task title uses DS font-size + font-weight tokens', () => {
    const { getByText } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    const taskTitle = getByText('Resolve title exception');
    expect(taskTitle.style.fontSize).toBe('var(--font-size-base)');
    expect(taskTitle.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(taskTitle.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('empty state uses DS font-size-base token', () => {
    const { container } = render(
      <BlockingItems tasks={[]} parties={[]} />,
    );
    const p = container.querySelector('p') as HTMLElement;
    expect(p.style.fontSize).toBe('var(--font-size-base)');
    expect(p.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('footer summary uses DS font-size + font-weight tokens', () => {
    const { getByText } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    // Select the footer blocking-summary span by its text content (robust regardless of root element).
    const footerText = getByText(/blocking stage progression/) as HTMLElement;
    expect(footerText.style.fontSize).toBe('var(--font-size-sm)');
    expect(footerText.style.fontWeight).toBe('var(--font-weight-semibold)');
    expect(footerText.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ── 3b. Behavioral ACs: sort order, empty state, overdue styling ──────────────

describe('BlockingItems — sort order (AC4a)', () => {
  it('renders incomplete tasks before complete ones in DOM order', () => {
    // Feed complete-first to prove the component re-sorts, not relies on input order.
    const { container } = render(
      <BlockingItems
        tasks={[doneTask, blockedTask, todoTask, inProgressTask]}
        parties={[ownerParty]}
      />,
    );
    const titles = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    )
      .map((b) => b.textContent)
      // status chips only (drop the header pill which reads "N open"/"All clear")
      .filter((t) => ['Blocked', 'In progress', 'Complete', 'Not started'].includes(t ?? ''));
    // Incomplete chips (Not started / In progress / Blocked) must all precede 'Complete'.
    const completeIdx = titles.indexOf('Complete');
    const incompleteIdxs = titles
      .map((t, i) => (t !== 'Complete' ? i : -1))
      .filter((i) => i >= 0);
    expect(completeIdx).toBeGreaterThan(-1);
    expect(Math.max(...incompleteIdxs)).toBeLessThan(completeIdx);
  });
});

describe('BlockingItems — empty state (AC4b)', () => {
  it('shows the role-scoped empty message and renders NO footer', () => {
    const { container, getByText } = render(
      <BlockingItems tasks={[]} parties={[]} />,
    );
    expect(
      getByText('No blocking items visible for your role in this stage.'),
    ).toBeTruthy();
    // Footer only renders when tasks.length > 0; empty state must have no footer/summary.
    expect(container.textContent).not.toMatch(/blocking stage progression/);
    expect(container.textContent).not.toMatch(/ready to proceed/);
  });
});

describe('BlockingItems — overdue styling (AC4c)', () => {
  it('colors an overdue incomplete task due-span with var(--color-danger)', () => {
    // Past due date + incomplete status => isOverdue true => taskDueOverdue color.
    const overdueTask = makeTask({
      id: '66666666-6666-6666-6666-666666666666',
      status: 'blocked',
      title: 'Overdue exception',
      dueDate: '2020-01-01T00:00:00.000Z',
    });
    const { getByText } = render(
      <BlockingItems tasks={[overdueTask]} parties={[ownerParty]} />,
    );
    const dueSpan = getByText(/^Due /);
    expect(dueSpan.style.color).toBe('var(--color-danger)');
    expect(dueSpan.style.fontWeight).toBe('var(--font-weight-semibold)');
  });

  it('does NOT apply danger color to a future-dated due-span', () => {
    // blockedTask is due 2027 (future) => not overdue => dim, not danger.
    const { getByText } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    const dueSpan = getByText(/^Due /);
    expect(dueSpan.style.color).toBe('var(--color-text-dim)');
  });
});

// ── 4. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const COMPONENT_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/features/dd/BlockingItems.tsx'),
  'utf-8',
);

describe('BlockingItems — source-level AC invariants', () => {
  it('imports Badge from @rede/design-system', () => {
    // REA-51 merged Card + BadgeTone alongside Badge; match the destructured import broadly.
    expect(COMPONENT_SOURCE).toMatch(/import \{[^}]*Badge[^}]*\} from '@rede\/design-system'/);
  });

  it('the old rgba count-pill backgrounds are GONE', () => {
    expect(COMPONENT_SOURCE).not.toMatch(/rgba\(\s*217/);
    expect(COMPONENT_SOURCE).not.toMatch(/rgba\(\s*127/);
  });

  it('contains no hex color literals', () => {
    const hexColors =
      COMPONENT_SOURCE.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
    expect(hexColors).toEqual([]);
  });

  it('design-token props use CSS-var tokens, not raw px/numeric (16px glyph excepted)', () => {
    // fontSize/fontWeight/letterSpacing/gap values must reference a var(--token).
    // The single allowed exception is the status-icon glyph fontSize '16px'.
    const tokenProps = ['fontSize', 'fontWeight', 'letterSpacing', 'gap'];
    const offenders: string[] = [];
    for (const prop of tokenProps) {
      const re = new RegExp(`${prop}:\\s*'([^']*)'`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(COMPONENT_SOURCE)) !== null) {
        const value = m[1];
        if (value === undefined) continue;
        if (value === '16px') continue; // documented glyph exception
        if (/\d+px/.test(value) || /^\d+$/.test(value)) {
          offenders.push(`${prop}: '${value}'`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('never branches on viewer.role (projection-only role gating)', () => {
    // The banned construct is gating on the VIEWER's role; the doc comment's
    // prose use of the word "viewer" is legitimate, so only the .role access
    // (and a `viewer` identifier reference) are flagged.
    expect(COMPONENT_SOURCE).not.toMatch(/viewer\s*\.\s*role/);
    expect(COMPONENT_SOURCE).not.toMatch(/\bviewer\s*[.[]/);
  });

  it('header title fontSize is a var(--…) reference, not a literal (AC2c)', () => {
    // AC2c expressed as the spec rubric: every residual inline fontSize must
    // match /^var\(--/. Assert it at the source level for the header title token.
    const m = COMPONENT_SOURCE.match(/headerTitle:\s*\{[^}]*?fontSize:\s*'([^']*)'/s);
    expect(m).not.toBeNull();
    expect(m?.[1]).toMatch(/^var\(--/);
  });
});

// ── 5. expected_failure sensor (model-upgrade canary) ─────────────────────────
//
// Seeded red-on-main assertion for a not-yet-built path: BlockingItems renders
// status chips as DS <Badge> primitives but does NOT yet surface a per-task
// machine-readable status data-attribute (e.g. data-task-status) on the row for
// downstream automation. This is a known-weak path. When a future model/build
// adds it, flip `it.fails` -> `it` and this becomes a real covered criterion.
describe('BlockingItems — expected_failure (model-upgrade sensor)', () => {
  it.fails('exposes a machine-readable per-task status attribute on each row', () => {
    const { container } = render(
      <BlockingItems tasks={[blockedTask]} parties={[ownerParty]} />,
    );
    // Not yet implemented — no data-task-status attribute exists today.
    const row = container.querySelector('[data-task-status]');
    expect(row).not.toBeNull();
  });
});
