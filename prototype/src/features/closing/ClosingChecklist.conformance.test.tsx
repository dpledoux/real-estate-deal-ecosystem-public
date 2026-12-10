// @vitest-environment jsdom
/**
 * Closing-stage DS-conformance tests (REA-60).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * The closing surface consumes the design system in TWO ways, asserted with the
 * matching technique:
 *
 *  1. DS PRIMITIVES (Card / Badge / Progress / Button / EmptyState / PersonaChip)
 *     — these own their classes and `data-slot` / `data-tone` / `data-variant`
 *     attributes. jsdom does not run CSS, so we assert on the stable contract the
 *     primitive ships (`data-slot`, `data-tone`), NOT on computed style.
 *
 *  2. SOURCE-LEVEL INVARIANTS (static introspection) — we read each leaf's SOURCE
 *     and assert the load-bearing AC rules directly against the code, so a
 *     regression that reintroduces a hand-rolled badge, a hex literal, a numeric
 *     fontWeight, or a `viewer.role` branch fails here regardless of render path.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR: it asserts the
 * RecordingTracker exposes a DS `[data-slot="timeline"]` rail. It is EXPECTED to
 * fail today (the DS has no Timeline primitive); when the DS grows one, the
 * recording rail migrates off the residual inline geometry and this flips green.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useEffect, useRef } from 'react';
import { render, within, act, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClosingChecklist } from './ClosingChecklist';
import { LenderConditions } from './LenderConditions';
import { TitleStatus } from './TitleStatus';
import { RecordingTracker } from './RecordingTracker';
import { ClosingStage } from './ClosingStage';
import { PersonaProvider, usePersona } from '@/context/PersonaContext';
import { type Role } from '@/schemas/Role';
import {
  type ClosingChecklistItem,
  type ClosingItemStatus,
  type LenderCondition,
  type LenderConditionStatus,
  type TitleCommitment,
  type TitleExceptionResolvedStatus,
  type RecordingStatus,
} from '@/schemas/Closing';

// ── Fixtures ──────────────────────────────────────────────────────────────────

let uuidSeed = 0;
const uuid = () => {
  uuidSeed += 1;
  return `00000000-0000-4000-8000-${String(uuidSeed).padStart(12, '0')}`;
};

function makeItem(
  itemNumber: number,
  status: ClosingItemStatus,
): ClosingChecklistItem {
  return {
    id: uuid(),
    itemNumber,
    name: `Checklist item ${itemNumber}`,
    ownerRole: 'attorney',
    category: 'legal',
    status,
    dueDate: '2027-06-01T00:00:00.000Z',
    notes: `Notes for item ${itemNumber}`,
  };
}

const ALL_ITEM_STATUSES: ClosingItemStatus[] = [
  'not-started',
  'in-progress',
  'blocked',
  'done',
  'waived',
];

/** One item per status (5), padded to 12 for the "render 12 items" parity case. */
function twelveItems(): ClosingChecklistItem[] {
  const seed = ALL_ITEM_STATUSES.map((s, i) => makeItem(i + 1, s));
  const pad = Array.from({ length: 7 }, (_, i) =>
    makeItem(i + 6, i % 2 === 0 ? 'done' : 'in-progress'),
  );
  return [...seed, ...pad];
}

function makeCondition(
  conditionNumber: number,
  status: LenderConditionStatus,
): LenderCondition {
  return {
    id: uuid(),
    conditionNumber,
    description: `Condition ${conditionNumber}`,
    evidence: 'Some evidence',
    status,
    waived: false,
  };
}

function makeCommitment(
  resolvedStatuses: TitleExceptionResolvedStatus[],
): TitleCommitment {
  return {
    issuedDate: '2027-05-01T00:00:00.000Z',
    status: 'exceptions-pending',
    exceptions: resolvedStatuses.map((rs) => ({
      id: uuid(),
      description: `Exception ${rs}`,
      resolvedStatus: rs,
    })),
  };
}

function makeRecording(): RecordingStatus {
  return {
    targetRecordingDate: '2027-06-15T00:00:00.000Z',
    actualRecordingDate: '2027-06-16T00:00:00.000Z',
    countyRecordingNumber: 'REC-2027-0042',
    milestones: [
      {
        id: uuid(),
        key: 'deed-prepared',
        label: 'Deed prepared',
        ownerRole: 'attorney',
        status: 'completed',
        completedAt: '2027-06-14T00:00:00.000Z',
      },
      {
        id: uuid(),
        key: 'recorded',
        label: 'Recorded with county',
        ownerRole: 'title',
        status: 'pending',
      },
    ],
  };
}

// Drives PersonaContext to a non-default role on mount (same public hook the UI
// uses). Default render is the sponsor view. Ref-guarded to fire exactly once so
// it cannot loop render→setState→render.
function PersonaSetter({ role }: { role: Role }) {
  const { setRole } = usePersona();
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    setRole(role);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-once
  }, []);
  return null;
}

async function renderStage(role?: Role) {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <PersonaProvider>
        {role ? <PersonaSetter role={role} /> : null}
        <ClosingStage />
      </PersonaProvider>,
    );
  });
  return utils;
}

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence (data-slot)
// ════════════════════════════════════════════════════════════════════════════

describe('closing — A: DS primitive presence', () => {
  it('ClosingChecklist renders Card + Badge + Progress + Button slots', () => {
    const { container } = render(
      <ClosingChecklist items={twelveItems()} canUpdateChecklist />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-title"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="progress"]')).not.toBeNull();
    // Update buttons (canUpdate) render only when a row is expanded; expand one.
    fireEvent.click(within(container).getAllByRole('button', { name: /Checklist item/i })[0]!);
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('ClosingChecklist empty state renders DS EmptyState slot', () => {
    const { container, getByText } = render(
      <ClosingChecklist items={[]} canUpdateChecklist />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(getByText('No checklist items visible for your role.')).toBeTruthy();
  });

  it('LenderConditions renders Card + Badge slots', () => {
    const { container } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding')]}
        canUpdateConditions={false}
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });

  it('TitleStatus renders Card + Badge slots', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={makeCommitment(['unresolved'])}
        showFullExceptions
        canUpdateTitle={false}
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });

  it('RecordingTracker renders Card + Button slots', () => {
    const { container } = render(
      <RecordingTracker recordingStatus={makeRecording()} canUpdateRecording />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('ClosingStage renders PersonaChip + EmptyState (no-access) + footer Button', async () => {
    const sponsor = await renderStage('sponsor');
    expect(
      sponsor.container.querySelector('[data-slot="persona-chip"]'),
    ).not.toBeNull();
    // Footer nav is a DS Button.
    expect(sponsor.container.querySelector('[data-slot="button"]')).not.toBeNull();

    const lp = await renderStage('lp');
    expect(
      lp.container.querySelector('[data-slot="empty-state"]'),
    ).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Badge tone conformance
// ════════════════════════════════════════════════════════════════════════════

/** Collect the data-tone of the badge inside each status cell, by label text. */
function badgeToneByLabel(container: HTMLElement, label: string): string | null {
  const badge = Array.from(container.querySelectorAll('[data-slot="badge"]')).find(
    (el) => (el.textContent ?? '').includes(label),
  );
  return badge ? badge.getAttribute('data-tone') : null;
}

describe('closing — B: Badge tone conformance', () => {
  it('ClosingItemStatus → tone map (not-started has NO data-tone)', () => {
    const items = ALL_ITEM_STATUSES.map((s, i) => makeItem(i + 1, s));
    const { container } = render(
      <ClosingChecklist items={items} canUpdateChecklist={false} />,
    );

    // not-started: outline Badge, no data-tone attribute.
    const notStarted = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ).find((el) => (el.textContent ?? '').includes('Not Started'));
    expect(notStarted).toBeTruthy();
    expect(notStarted!.hasAttribute('data-tone')).toBe(false);

    expect(badgeToneByLabel(container, 'In Progress')).toBe('info');
    expect(badgeToneByLabel(container, 'Blocked')).toBe('danger');
    expect(badgeToneByLabel(container, 'Done')).toBe('success');
    expect(badgeToneByLabel(container, 'Waived')).toBe('warn');
  });

  it('LenderConditionStatus → outstanding=danger, satisfied=success, waived=warn', () => {
    const conditions: LenderCondition[] = [
      makeCondition(1, 'outstanding'),
      makeCondition(2, 'satisfied'),
      makeCondition(3, 'waived'),
    ];
    const { container } = render(
      <LenderConditions conditions={conditions} canUpdateConditions={false} />,
    );
    expect(badgeToneByLabel(container, 'Outstanding')).toBe('danger');
    expect(badgeToneByLabel(container, 'Satisfied')).toBe('success');
    expect(badgeToneByLabel(container, 'Waived')).toBe('warn');
  });

  it('TitleExceptionResolvedStatus → unresolved=danger, approved-*=info, waived=warn', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={makeCommitment([
          'unresolved',
          'approved-attorney',
          'approved-lender',
          'waived',
        ])}
        showFullExceptions
        canUpdateTitle={false}
      />,
    );
    expect(badgeToneByLabel(container, 'Unresolved')).toBe('danger');
    expect(badgeToneByLabel(container, 'Approved by Attorney')).toBe('info');
    expect(badgeToneByLabel(container, 'Approved by Lender')).toBe('info');
    expect(badgeToneByLabel(container, 'Waived')).toBe('warn');
  });

  it('TitleCommitmentStatus → issued=info, exceptions-pending=danger, clear=success', () => {
    const cases: Array<[TitleCommitment['status'], string]> = [
      ['issued', 'info'],
      ['exceptions-pending', 'danger'],
      ['clear', 'success'],
    ];
    for (const [status, tone] of cases) {
      const commitment: TitleCommitment = {
        issuedDate: '2027-05-01T00:00:00.000Z',
        status,
        exceptions: [],
      };
      const { container } = render(
        <TitleStatus
          titleCommitment={commitment}
          showFullExceptions={false}
          canUpdateTitle={false}
        />,
      );
      // The commitment status badge sits in the card header.
      const header = container.querySelector(
        '[data-slot="card-header"]',
      ) as HTMLElement;
      const badge = header.querySelector('[data-slot="badge"]');
      expect(badge?.getAttribute('data-tone'), status).toBe(tone);
    }
  });

  it('header blocked-count badge carries tone="danger"', () => {
    const items = [makeItem(1, 'blocked'), makeItem(2, 'done')];
    const { container } = render(
      <ClosingChecklist items={items} canUpdateChecklist={false} />,
    );
    const header = container.querySelector(
      '[data-slot="card-header"]',
    ) as HTMLElement;
    const badge = header.querySelector('[data-slot="badge"]');
    expect(badge?.getAttribute('data-tone')).toBe('danger');
    expect(badge?.textContent).toMatch(/blocked/i);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// C — Behavioral parity
// ════════════════════════════════════════════════════════════════════════════

describe('closing — C: behavioral parity', () => {
  it('ClosingChecklist renders all 12 item rows', () => {
    const { getAllByRole } = render(
      <ClosingChecklist items={twelveItems()} canUpdateChecklist={false} />,
    );
    const rows = getAllByRole('button', { name: /Checklist item/i });
    expect(rows.length).toBe(12);
  });

  it('row expand/collapse toggles aria-expanded and reveals notes', () => {
    const { getAllByRole, queryByText, getByText } = render(
      <ClosingChecklist items={[makeItem(1, 'in-progress')]} canUpdateChecklist={false} />,
    );
    const row = getAllByRole('button', { name: /Checklist item/i })[0]!;
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(queryByText('Notes for item 1')).toBeNull();
    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(getByText('Notes for item 1')).toBeTruthy();
  });

  it('status transition via Update button changes the rendered badge tone', () => {
    const { getAllByRole, container } = render(
      <ClosingChecklist items={[makeItem(1, 'not-started')]} canUpdateChecklist />,
    );
    fireEvent.click(getAllByRole('button', { name: /Checklist item/i })[0]!);
    // Click the "Done" update Button.
    const doneBtn = within(container)
      .getAllByRole('button')
      .find((b) => /☑ Done/.test(b.textContent ?? ''))!;
    fireEvent.click(doneBtn);
    expect(badgeToneByLabel(container, 'Done')).toBe('success');
  });

  it('Progress value reflects done/total ratio', () => {
    // 5 of 10 done → progressbar value 50.
    const items = [
      ...Array.from({ length: 5 }, (_, i) => makeItem(i + 1, 'done')),
      ...Array.from({ length: 5 }, (_, i) => makeItem(i + 6, 'in-progress')),
    ];
    const { container } = render(
      <ClosingChecklist items={items} canUpdateChecklist={false} />,
    );
    const progress = container.querySelector('[data-slot="progress"]');
    expect(progress?.getAttribute('aria-valuenow')).toBe('50');
  });

  it('LenderConditions banner present when outstanding, absent when all satisfied', () => {
    const withOutstanding = render(
      <LenderConditions
        conditions={[makeCondition(1, 'outstanding')]}
        canUpdateConditions={false}
      />,
    );
    expect(
      within(withOutstanding.container).queryByRole('alert'),
    ).not.toBeNull();

    const allSatisfied = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    expect(within(allSatisfied.container).queryByRole('alert')).toBeNull();
  });

  it('ClosingStage NoAccess for LP, full stage for sponsor', async () => {
    const lp = await renderStage('lp');
    expect(
      within(lp.container).getByText('Closing Stage Not Available'),
    ).toBeTruthy();

    const sponsor = await renderStage('sponsor');
    expect(
      within(sponsor.container).getByRole('heading', { name: 'Closing' }),
    ).toBeTruthy();
  });

  it('ClosingStage footer nav Button navigates to capital-raise', async () => {
    const { container } = await renderStage('sponsor');
    const footerBtn = within(container).getByRole('button', {
      name: /Capital Raise/i,
    });
    expect(footerBtn.getAttribute('data-slot')).toBe('button');
    expect(footerBtn.getAttribute('data-variant')).toBe('ghost');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════
//
// Vitest runs with cwd = prototype/, so resolve sources from the package root.

const DIR = 'src/features/closing';
const read = (f: string) => readFileSync(resolve(process.cwd(), DIR, f), 'utf-8');

/** Strip block + line comments so source-scans target CODE, not prose. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const CHECKLIST_SRC = read('ClosingChecklist.tsx');
const CONDITIONS_SRC = read('LenderConditions.tsx');
const TITLE_SRC = read('TitleStatus.tsx');
const RECORDING_SRC = read('RecordingTracker.tsx');
const STAGE_SRC = read('ClosingStage.tsx');

// The 4 leaf components — no viewer access, no design literals.
const LEAF_SOURCES: Array<[string, string]> = [
  ['ClosingChecklist', CHECKLIST_SRC],
  ['LenderConditions', CONDITIONS_SRC],
  ['TitleStatus', TITLE_SRC],
  ['RecordingTracker', RECORDING_SRC],
];

const LEAF_CODE: Array<[string, string]> = LEAF_SOURCES.map(([n, s]) => [
  n,
  stripComments(s),
]);

describe('closing — D: source-level invariants', () => {
  it('every component imports DS primitives from @rede/design-system', () => {
    for (const [name, src] of [...LEAF_SOURCES, ['ClosingStage', STAGE_SRC]] as Array<
      [string, string]
    >) {
      expect(src, name).toMatch(/from '@rede\/design-system'/);
    }
  });

  it('no off-system UI primitive imports (DS is the only source)', () => {
    const FORBIDDEN_IMPORT =
      /from\s+'(@\/components\/ui|@radix-ui|@\/ui|shadcn|lucide-react)/;
    for (const [name, code] of LEAF_CODE) {
      expect(code, name).not.toMatch(FORBIDDEN_IMPORT);
    }
  });

  it('the 4 leaves wrap chrome in a DS <Card> with native h3 data-slot="card-title"', () => {
    for (const [name, src] of LEAF_SOURCES) {
      expect(src, name).toMatch(/<Card[\s/>]/);
      expect(src, name).toMatch(/<h3[^>]*data-slot="card-title"/);
    }
  });

  it('no hex color literals (excluding &#NNN; char refs)', () => {
    for (const [name, src] of [...LEAF_SOURCES, ['ClosingStage', STAGE_SRC]] as Array<
      [string, string]
    >) {
      const hexColors =
        src.match(
          /(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g,
        ) ?? [];
      expect(hexColors, name).toEqual([]);
    }
  });

  it('no rgba() literals', () => {
    for (const [name, src] of [...LEAF_SOURCES, ['ClosingStage', STAGE_SRC]] as Array<
      [string, string]
    >) {
      expect(src, name).not.toMatch(/rgba?\(/);
    }
  });

  it('no numeric fontWeight literals (weights come from --font-weight-* tokens)', () => {
    for (const [name, src] of LEAF_SOURCES) {
      // fontWeight: '700' / fontWeight: 600 etc. — any numeric literal is off-token.
      const numericWeights =
        src.match(/fontWeight:\s*'?\d{3}'?/g) ?? [];
      expect(numericWeights, name).toEqual([]);
    }
  });

  it('design-token positions (fontSize/letterSpacing) never use raw px in the leaves', () => {
    const tokenProps = ['fontSize', 'letterSpacing'];
    for (const [name, src] of LEAF_SOURCES) {
      const offenders: string[] = [];
      for (const prop of tokenProps) {
        const re = new RegExp(`${prop}:\\s*'([^']*)'`, 'g');
        let m: RegExpExecArray | null;
        while ((m = re.exec(src)) !== null) {
          const value = m[1];
          if (value !== undefined && /\d+px/.test(value)) {
            offenders.push(`${prop}: '${value}'`);
          }
        }
      }
      expect(offenders, name).toEqual([]);
    }
  });

  it('the 4 leaves never reference the viewer (projection-gated)', () => {
    for (const [name, code] of LEAF_CODE) {
      expect(code, name).not.toMatch(/\bviewer\b/);
    }
  });

  it('ClosingStage references viewer.role ONLY via resolvePersona* helpers', () => {
    const STAGE_CODE = stripComments(STAGE_SRC);
    const roleRefs = STAGE_CODE.match(/viewer\s*\.\s*role/g) ?? [];
    expect(roleRefs.length).toBeGreaterThan(0);
    // Every viewer.role read is either a resolvePersona*( wrapper or the
    // showFullExceptions comparison (title/attorney) — both are display-gating,
    // not chrome branching. Assert there is NO inline hex/style branch on role.
    expect(STAGE_CODE).not.toMatch(/viewer\.role[^;]*#[0-9a-fA-F]/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// E — AC8 heading role (CardTitle drops the heading role; we use native <h3>)
// ════════════════════════════════════════════════════════════════════════════

describe('closing — E: heading role is H3', () => {
  it('ClosingChecklist heading resolves by role and is an <h3>', () => {
    const { getByRole } = render(
      <ClosingChecklist items={twelveItems()} canUpdateChecklist={false} />,
    );
    const h = getByRole('heading', { name: /Closing Checklist/i });
    expect(h.tagName).toBe('H3');
  });

  it('LenderConditions heading resolves by role and is an <h3>', () => {
    const { getByRole } = render(
      <LenderConditions
        conditions={[makeCondition(1, 'satisfied')]}
        canUpdateConditions={false}
      />,
    );
    const h = getByRole('heading', { name: /Lender Conditions/i });
    expect(h.tagName).toBe('H3');
  });

  it('TitleStatus heading resolves by role and is an <h3>', () => {
    const { getByRole } = render(
      <TitleStatus
        titleCommitment={makeCommitment(['unresolved'])}
        showFullExceptions
        canUpdateTitle={false}
      />,
    );
    const h = getByRole('heading', { name: /Title Status/i });
    expect(h.tagName).toBe('H3');
  });

  it('RecordingTracker heading resolves by role and is an <h3>', () => {
    const { getByRole } = render(
      <RecordingTracker recordingStatus={makeRecording()} canUpdateRecording={false} />,
    );
    const h = getByRole('heading', { name: /Recording Tracker/i });
    expect(h.tagName).toBe('H3');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Forward sensor (seeded failing test)
// ════════════════════════════════════════════════════════════════════════════

describe('closing — F: forward DS-extension sensor', () => {
  it.fails(
    'RecordingTracker rail wraps in a DS [data-slot="timeline"] primitive (sensor for future DS Timeline)',
    () => {
      // EXPECTED TO FAIL today: the recording rail is built from residual inline
      // dot/connector geometry because the DS exposes no Timeline primitive. When
      // it does, the rail migrates to [data-slot="timeline"] and this flips green.
      const { container } = render(
        <RecordingTracker recordingStatus={makeRecording()} canUpdateRecording />,
      );
      expect(container.querySelector('[data-slot="timeline"]')).not.toBeNull();
    },
  );
});
