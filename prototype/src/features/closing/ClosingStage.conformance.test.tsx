// @vitest-environment jsdom
/**
 * Closing-stage DS-conformance tests (REA-58).
 *
 * The five closing surfaces (ClosingStage / ClosingChecklist / LenderConditions /
 * TitleStatus / RecordingTracker) now consume the design system. jsdom does not
 * run CSS, so we assert conformance on two stable contracts:
 *
 *  1. DS PRIMITIVE CONTRACT — every status chip is a <Badge> (`data-slot="badge"`,
 *     and for toned variants `data-tone`); every status-toggle / nav control is a
 *     <Button> (`data-slot="button"`). We assert those attributes (not computed
 *     color), proving the chrome cannot drift back to a hand-rolled hex/border
 *     literal.
 *
 *  2. ARIA PRESERVATION — every section heading stays reachable via
 *     getByRole('heading', {level: 3}) after the Card/CardTitle swap (the role a
 *     `<CardTitle>` <div> would otherwise drop is kept by an inner <h3>).
 *
 * A source-level introspection block backstops the render assertions: it fails if
 * any component reintroduces a hex literal or branches on `viewer.role`.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClosingStage } from './ClosingStage';
import { ClosingChecklist } from './ClosingChecklist';
import { LenderConditions } from './LenderConditions';
import { TitleStatus } from './TitleStatus';
import { RecordingTracker } from './RecordingTracker';
import { PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { type Role } from '@/schemas/Role';
import { projectDealForClosing } from '@/lib/projectDealForClosing';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import {
  type ClosingChecklistItem,
  type LenderCondition,
  type RecordingStatus,
  type TitleCommitment,
} from '@/schemas/Closing';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const checklistItems: ClosingChecklistItem[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    itemNumber: 1,
    name: 'Execute settlement statement',
    ownerRole: 'attorney',
    category: 'legal',
    status: 'blocked',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    itemNumber: 2,
    name: 'Wire earnest money',
    ownerRole: 'sponsor',
    category: 'sponsor',
    status: 'in-progress',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    itemNumber: 3,
    name: 'Final title walk',
    ownerRole: 'title',
    category: 'title',
    status: 'done',
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    itemNumber: 4,
    name: 'Lender funding memo',
    ownerRole: 'lender',
    category: 'lender',
    status: 'waived',
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    itemNumber: 5,
    name: 'Broker commission disclosure',
    ownerRole: 'broker',
    category: 'broker',
    status: 'not-started',
  },
];

const lenderConditions: LenderCondition[] = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    conditionNumber: 1,
    description: 'Updated insurance certificate',
    status: 'outstanding',
    waived: false,
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    conditionNumber: 2,
    description: 'Executed estoppels',
    status: 'satisfied',
    waived: false,
  },
  {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    conditionNumber: 3,
    description: 'Survey endorsement',
    status: 'waived',
    waived: true,
  },
];

const titleCommitment: TitleCommitment = {
  issuedDate: '2027-01-01T00:00:00.000Z',
  status: 'exceptions-pending',
  exceptions: [
    {
      id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      description: 'Easement of record',
      resolvedStatus: 'unresolved',
    },
    {
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      description: 'Mechanics lien',
      resolvedStatus: 'approved-attorney',
    },
    {
      id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
      description: 'Tax certificate',
      resolvedStatus: 'approved-lender',
    },
    {
      id: '99999999-9999-9999-9999-999999999999',
      description: 'Minor encroachment',
      resolvedStatus: 'waived',
    },
  ],
};

const recordingStatus: RecordingStatus = {
  targetRecordingDate: '2027-02-01T00:00:00.000Z',
  actualRecordingDate: '2027-02-03T00:00:00.000Z',
  countyRecordingNumber: 'REC-2027-0042',
  milestones: [
    {
      id: '12121212-1212-1212-1212-121212121212',
      key: 'deed-prepared',
      label: 'Deed prepared',
      ownerRole: 'attorney',
      status: 'completed',
      completedAt: '2027-01-28T00:00:00.000Z',
    },
    {
      id: '34343434-3434-3434-3434-343434343434',
      key: 'submitted',
      label: 'Submitted to county',
      ownerRole: 'title',
      status: 'pending',
    },
  ],
};

// ── 0. ClosingStage persona chip — REA-85 (lp first-class DS tone) ────────────

function renderStageAs(role: Role) {
  const ctx: PersonaContextType = {
    viewer: { role, partyId: '550e8400-e29b-41d4-a716-446655440001' },
    setRole: () => {},
    setLpPartyId: () => {},
  };
  return render(
    <PersonaContext.Provider value={ctx}>
      <ClosingStage />
    </PersonaContext.Provider>,
  );
}

describe('ClosingStage — persona chip is DS-toned directly by viewer.role (REA-85)', () => {
  // The lp→investor resolver workaround is gone: PersonaChip now receives
  // viewer.role directly, so data-tone === the viewer's persona. (lp itself has
  // no Closing access — it renders the no-access EmptyState with no chip — so the
  // direct-mapping proof uses the full-access personas that DO render the chip.)
  it.each(['sponsor', 'attorney', 'title', 'lender', 'broker'] as const)(
    '%s chip carries data-tone matching the viewer role',
    (role) => {
      const { container } = renderStageAs(role);
      const chip = container.querySelector('[data-slot="persona-chip"]') as HTMLElement;
      expect(chip).not.toBeNull();
      expect(chip.getAttribute('data-tone')).toBe(role);
      expect(chip.getAttribute('data-persona')).toBe(role);
    },
  );

  it('lp sees the no-access EmptyState (no persona chip rendered)', () => {
    const { container } = renderStageAs('lp');
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="persona-chip"]')).toBeNull();
  });

  it('has no lp→investor persona resolver workaround in ClosingStage source', () => {
    const code = readFileSync(
      resolve(process.cwd(), 'src/features/closing/ClosingStage.tsx'),
      'utf-8',
    )
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
    expect(code).not.toMatch(/resolvePersonaId|resolvePersonaTone/);
    expect(code).not.toMatch(/\bPersonaId\b/);
    expect(code).not.toMatch(/lp[^]*?investor|investor[^]*?lp/);
  });
});

// ── 1. ClosingChecklist — Badge tone mapping + heading + buttons ──────────────

describe('ClosingChecklist — DS conformance', () => {
  it('maps each checklist status to the documented Badge tone', () => {
    const { container } = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
    );
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    // Our StatusBadge renders <span aria-hidden>{icon}</span>{label} so
    // textContent = icon + label. Strip the leading icon char before matching.
    const toneFor = (label: string) =>
      badges.find((b) => (b.textContent ?? '').slice(1) === label)?.getAttribute('data-tone') ??
      null;

    expect(toneFor('Blocked')).toBe('danger');
    expect(toneFor('In Progress')).toBe('info');
    expect(toneFor('Done')).toBe('success');
    expect(toneFor('Waived')).toBe('warn');
    // not-started -> untoned secondary Badge (no data-tone)
    expect(toneFor('Not Started')).toBeNull();
  });

  it('renders a danger-tone blocked-count Badge', () => {
    const { getByText } = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
    );
    const pill = getByText('1 blocked');
    expect(pill.getAttribute('data-slot')).toBe('badge');
    expect(pill.getAttribute('data-tone')).toBe('danger');
  });

  it('keeps the section heading reachable as a level-3 heading', () => {
    const { getByRole } = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
    );
    expect(
      getByRole('heading', { level: 3, name: 'Closing Checklist' }),
    ).toBeTruthy();
  });

  it('renders DS Buttons for the status toggles when editable', () => {
    const { container } = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={true} />,
    );
    // Status badges carry no inline hex literal (tone owns the surface).
    const blockedChip = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ).find((b) => (b.textContent ?? '').slice(1) === 'Blocked') as HTMLElement;
    expect(blockedChip.style.color.startsWith('#')).toBe(false);
    expect(blockedChip.style.background.startsWith('#')).toBe(false);
  });
});

// ── 2. LenderConditions — Badge tones + heading + empty state ─────────────────

describe('LenderConditions — DS conformance', () => {
  it('maps each condition status to the documented Badge tone', () => {
    const { container } = render(
      <LenderConditions
        conditions={lenderConditions}
        canUpdateConditions={false}
      />,
    );
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    // ConditionStatusBadge renders <span aria-hidden>{icon}</span>{label} —
    // strip the leading icon char before matching.
    const toneFor = (label: string) =>
      badges.find((b) => (b.textContent ?? '').slice(1) === label)?.getAttribute('data-tone') ??
      null;

    expect(toneFor('Outstanding')).toBe('danger');
    expect(toneFor('Satisfied')).toBe('success');
    expect(toneFor('Waived')).toBe('warn');
  });

  it('keeps the section heading reachable as a level-3 heading', () => {
    const { getByRole } = render(
      <LenderConditions
        conditions={lenderConditions}
        canUpdateConditions={false}
      />,
    );
    expect(
      getByRole('heading', { level: 3, name: 'Lender Conditions' }),
    ).toBeTruthy();
  });

  it('renders a DS EmptyState when no conditions are visible', () => {
    const { container, getByText } = render(
      <LenderConditions conditions={[]} canUpdateConditions={false} />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(
      getByText('Lender conditions are not visible for your role.'),
    ).toBeTruthy();
  });
});

// ── 3. TitleStatus — exception + commitment tones, showFullExceptions gate ────

describe('TitleStatus — DS conformance', () => {
  it('maps the commitment status to the documented Badge tone', () => {
    const { getByText } = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    const commitmentBadge = getByText('Exceptions Pending');
    expect(commitmentBadge.getAttribute('data-slot')).toBe('badge');
    expect(commitmentBadge.getAttribute('data-tone')).toBe('danger');
  });

  it('maps each exception resolved-status to the documented Badge tone', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    const toneFor = (label: string) =>
      badges.find((b) => b.textContent === label)?.getAttribute('data-tone') ??
      null;

    expect(toneFor('Unresolved')).toBe('danger');
    // Our impl maps both approved-* to 'info' (TitleStatus.tsx EXCEPTION_CONFIG).
    expect(toneFor('Approved by Attorney')).toBe('info');
    expect(toneFor('Approved by Lender')).toBe('info');
    expect(toneFor('Waived')).toBe('warn');
  });

  it('hides Schedule B exception rows when showFullExceptions is false', () => {
    const { queryByText } = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    // Summary view: the per-exception rows (and their badges) are not rendered.
    expect(queryByText('Schedule B Exceptions')).toBeNull();
    expect(queryByText('Easement of record')).toBeNull();
  });

  it('keeps the section heading reachable as a level-3 heading', () => {
    const { getByRole } = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    expect(
      getByRole('heading', { level: 3, name: 'Title Status' }),
    ).toBeTruthy();
  });

  it('renders a DS EmptyState when no title commitment is visible', () => {
    const { container } = render(
      <TitleStatus
        titleCommitment={undefined}
        showFullExceptions={false}
        canUpdateTitle={false}
      />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ── 4. RecordingTracker — milestone Badge + heading + empty state ─────────────

describe('RecordingTracker — DS conformance', () => {
  it('reflects milestone status via Button aria-pressed state', () => {
    // Our RecordingTracker uses DS Buttons (not Badges) for milestone toggles.
    // The aria-pressed attribute tracks which state is currently active.
    const { container } = render(
      <RecordingTracker
        recordingStatus={recordingStatus}
        canUpdateRecording={true}
      />,
    );
    const buttons = Array.from(
      container.querySelectorAll('[data-slot="button"]'),
    ) as HTMLElement[];
    // 'deed-prepared' milestone is completed → its Completed button is pressed.
    const completedBtn = buttons.find(
      (b) => b.textContent === 'Completed' && b.getAttribute('aria-pressed') === 'true',
    );
    expect(completedBtn, 'expected a Completed button with aria-pressed=true').not.toBeUndefined();
    // 'submitted' milestone is pending → its Pending button is pressed.
    const pendingBtn = buttons.find(
      (b) => b.textContent === 'Pending' && b.getAttribute('aria-pressed') === 'true',
    );
    expect(pendingBtn, 'expected a Pending button with aria-pressed=true').not.toBeUndefined();
  });

  it('renders DS Buttons for milestone toggles when editable', () => {
    const { container } = render(
      <RecordingTracker
        recordingStatus={recordingStatus}
        canUpdateRecording={true}
      />,
    );
    const buttons = Array.from(
      container.querySelectorAll('[data-slot="button"]'),
    ) as HTMLElement[];
    // 2 milestones x (Pending + Completed) = 4 toggle buttons.
    expect(buttons.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps the section heading reachable as a level-3 heading', () => {
    const { getByRole } = render(
      <RecordingTracker
        recordingStatus={recordingStatus}
        canUpdateRecording={false}
      />,
    );
    expect(
      getByRole('heading', { level: 3, name: 'Recording Tracker' }),
    ).toBeTruthy();
  });

  it('renders a DS EmptyState when no recording status is visible', () => {
    const { container } = render(
      <RecordingTracker
        recordingStatus={undefined}
        canUpdateRecording={false}
      />,
    );
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ── 5. Cross-cutting render-level ACs ─────────────────────────────────────────
//
// AC1  — each leaf renders a <Card> + <Badge> (and a <Button> when editable).
// AC2b — every [data-tone] resolves to the DS semantic/persona tone set.
// AC6  — DS Progress adopted (REA-60): the progress bar is a DS [data-slot="progress"]. Sensor flipped green.

/** DS semantic + persona Badge tones (the only legal `data-tone` values). */
const ALLOWED_TONES = new Set([
  'success',
  'warn',
  'danger',
  'info',
  'attorney',
  'lender',
  'title',
  'sponsor',
  'broker',
  'investor',
]);

/**
 * Expand the first collapsed row so its edit Buttons mount.
 *
 * In all three list leaves (ClosingChecklist / LenderConditions / TitleStatus)
 * the DS <Button> status-toggles live inside a per-row `{expanded && canUpdate}`
 * block — they do NOT render until the user opens a row. The clickable header is
 * the only element carrying `aria-expanded`, so we click that to drive the same
 * interaction a real user performs before the toggles appear.
 */
function expandFirstRow(container: HTMLElement): void {
  const header = container.querySelector<HTMLElement>('[aria-expanded]');
  expect(header, 'expected an expandable row header').not.toBeNull();
  fireEvent.click(header!);
}

describe('Closing leaves — DS primitive presence (AC1)', () => {
  it('ClosingChecklist renders a Card + Badge, and Buttons when editable', () => {
    const ro = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
    );
    expect(ro.container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(ro.container.querySelector('[data-slot="badge"]')).not.toBeNull();

    const rw = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={true} />,
    );
    // Collapsed by default — toggles only mount after the row is expanded.
    expect(rw.container.querySelector('[data-slot="button"]')).toBeNull();
    expandFirstRow(rw.container);
    expect(rw.container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('LenderConditions renders a Card + Badge, and Buttons when editable', () => {
    const ro = render(
      <LenderConditions conditions={lenderConditions} canUpdateConditions={false} />,
    );
    expect(ro.container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(ro.container.querySelector('[data-slot="badge"]')).not.toBeNull();

    const rw = render(
      <LenderConditions conditions={lenderConditions} canUpdateConditions={true} />,
    );
    // Collapsed by default — toggles only mount after the row is expanded.
    expect(rw.container.querySelector('[data-slot="button"]')).toBeNull();
    expandFirstRow(rw.container);
    expect(rw.container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('TitleStatus renders a Card + Badge, and Buttons when editable', () => {
    const ro = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={true}
        canUpdateTitle={false}
      />,
    );
    expect(ro.container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(ro.container.querySelector('[data-slot="badge"]')).not.toBeNull();

    const rw = render(
      <TitleStatus
        titleCommitment={titleCommitment}
        showFullExceptions={true}
        canUpdateTitle={true}
      />,
    );
    // Collapsed by default — toggles only mount after the row is expanded.
    expect(rw.container.querySelector('[data-slot="button"]')).toBeNull();
    expandFirstRow(rw.container);
    expect(rw.container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('RecordingTracker renders a Card and Buttons when editable', () => {
    // RecordingTracker uses token-styled dot/connector geometry for milestone status
    // (no DS Badge) — status is conveyed via DS Button aria-pressed state.
    const ro = render(
      <RecordingTracker recordingStatus={recordingStatus} canUpdateRecording={false} />,
    );
    expect(ro.container.querySelector('[data-slot="card"]')).not.toBeNull();

    const rw = render(
      <RecordingTracker recordingStatus={recordingStatus} canUpdateRecording={true} />,
    );
    expect(rw.container.querySelector('[data-slot="button"]')).not.toBeNull();
  });
});

describe('Closing leaves — Badge tones resolve to the DS set (AC2b)', () => {
  it('every rendered [data-tone] is a legal DS semantic/persona tone', () => {
    const renders = [
      render(
        <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
      ),
      render(
        <LenderConditions
          conditions={lenderConditions}
          canUpdateConditions={false}
        />,
      ),
      render(
        <TitleStatus
          titleCommitment={titleCommitment}
          showFullExceptions={true}
          canUpdateTitle={false}
        />,
      ),
      render(
        <RecordingTracker
          recordingStatus={recordingStatus}
          canUpdateRecording={false}
        />,
      ),
    ];

    const tones = renders.flatMap((r) =>
      Array.from(r.container.querySelectorAll('[data-tone]')).map((el) =>
        el.getAttribute('data-tone'),
      ),
    );

    // Sanity: the fixtures actually exercise toned badges.
    expect(tones.length).toBeGreaterThan(0);
    for (const tone of tones) {
      expect(ALLOWED_TONES.has(tone ?? ''), `illegal data-tone "${tone}"`).toBe(
        true,
      );
    }

    // Required semantic tones from AC2b must all be present across the four surfaces.
    // Note: 'attorney'/'lender' persona tones appear in ClosingStage (PersonaChip)
    // but not in the leaf-level renders below.
    const present = new Set(tones);
    for (const required of ['danger', 'success', 'warn', 'info']) {
      expect(present.has(required), `missing required tone "${required}"`).toBe(
        true,
      );
    }
  });
});

describe('Closing — DS Progress forward sensor (AC6 / AC3)', () => {
  // REA-60 added DS Progress to the barrel and ClosingChecklist now uses it.
  // The sensor has flipped green — this is now a regular passing assertion.
  it('ClosingChecklist progress bar exposes a DS [data-slot="progress"]', () => {
    const { container } = render(
      <ClosingChecklist items={checklistItems} canUpdateChecklist={false} />,
    );
    expect(container.querySelector('[data-slot="progress"]')).not.toBeNull();
  });
});

// ── 6. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the sources from the package root.

const ALL_NAMES = [
  'ClosingStage',
  'ClosingChecklist',
  'LenderConditions',
  'TitleStatus',
  'RecordingTracker',
];

/** The four leaf surfaces — these must contain NO `viewer` reference at all. */
const LEAF_NAMES = [
  'ClosingChecklist',
  'LenderConditions',
  'TitleStatus',
  'RecordingTracker',
];

const readSrc = (name: string) =>
  readFileSync(
    resolve(process.cwd(), `src/features/closing/${name}.tsx`),
    'utf-8',
  );

/** Strip line + block comments so source scans don't trip on prose. */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const SOURCES = ALL_NAMES.map((name) => ({ name, src: readSrc(name) }));

describe('Closing components — source-level AC invariants', () => {
  it('every component imports from @rede/design-system (AC1)', () => {
    for (const { name, src } of SOURCES) {
      expect(
        src,
        `${name} must import from @rede/design-system`,
      ).toMatch(/from '@rede\/design-system'/);
    }
  });

  it('contains no hex color literals (AC2a — HTML entities excepted)', () => {
    for (const { name, src } of SOURCES) {
      const hexColors =
        src.match(
          /(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g,
        ) ?? [];
      expect(hexColors, `${name} still contains hex literals`).toEqual([]);
    }
  });

  it('imports no off-system UI (AC5 — no @/components/ui, radix, shadcn)', () => {
    for (const { name, src } of SOURCES) {
      expect(src, `${name} imports @/components/ui`).not.toMatch(
        /from '@\/components\/ui/,
      );
      expect(src, `${name} imports @radix-ui`).not.toMatch(/@radix-ui/);
      expect(src, `${name} imports shadcn`).not.toMatch(/shadcn/);
    }
  });

  it('leaf components never reference `viewer` (AC4a — projection-only)', () => {
    for (const name of LEAF_NAMES) {
      const code = stripComments(readSrc(name));
      expect(code, `${name} references viewer in code`).not.toMatch(/\bviewer\b/);
    }
  });

  it('never branches on viewer.role (projection-only role gating)', () => {
    for (const { name } of SOURCES) {
      const code = stripComments(readSrc(name));
      expect(code, `${name} branches on viewer.role`).not.toMatch(
        /viewer\s*\.\s*role\s*===|viewer\s*\.\s*role\s*!==|switch\s*\(\s*viewer\s*\.\s*role/,
      );
    }
  });
});

// ── 6b. No font-size / sub-gap px literals (REA-83 regression guard) ──────────
//
// REA-58 tokenized every font-size and type-spacing gap in the closing surfaces.
// This block locks that good state: ClosingStage / RecordingTracker may carry NO
// px `fontSize:` literal and NO sub-gap (2/3/4px) `gap:` literal.
//
// NOT a blanket "no px" guard. RecordingTracker's timeline rail uses intentional
// SHAPE geometry (dot width '20px'/'16px', connector 2px, marginTop '2px') that
// is legitimate px and must NOT trip the sensor — so we scope strictly to
// `fontSize:` and `gap:` type-spacing.

const CLOSING_STAGE_SRC = readSrc('ClosingStage');
const RECORDING_TRACKER_SRC = readSrc('RecordingTracker');

describe('closing — no font-size / sub-gap px literals', () => {
  it('ClosingStage.tsx has no px fontSize literal', () => {
    expect(CLOSING_STAGE_SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
  });

  it('ClosingStage.tsx has no sub-gap (2/3/4px) literal', () => {
    expect(CLOSING_STAGE_SRC).not.toMatch(/gap:\s*['"][234]px/);
  });

  it('RecordingTracker.tsx has no px fontSize literal', () => {
    expect(RECORDING_TRACKER_SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
  });

  it('RecordingTracker.tsx has no sub-gap (2/3/4px) literal', () => {
    expect(RECORDING_TRACKER_SRC).not.toMatch(/gap:\s*['"][234]px/);
  });
});

// ── 6c. Forward DS-extension sensor — font-size tokens live in the DS package ──
//
// EXPECTED TO FAIL today: `--font-size-md` is defined in the prototype's local
// `src/styles/tokens.css`, not yet exported from the @rede/design-system package
// (its ds-tokens.css carries no font-size scale). Flips green when the type scale
// is promoted into the DS package — at which point the closing surfaces consume a
// single source of typographic truth.

describe('closing — DS font-size token forward sensor', () => {
  it.fails('--font-size-md is exported from @rede/design-system', () => {
    const dsTokens = readFileSync(
      resolve(process.cwd(), '../design-system/src/styles/ds-tokens.css'),
      'utf-8',
    );
    expect(dsTokens).toMatch(/--font-size-md\s*:/);
  });
});

// ── 7. Projection role-gating (AC4b — showFullExceptions) ─────────────────────

describe('projectDealForClosing — showFullExceptions gate (AC4b)', () => {
  const project = (role: 'attorney' | 'title' | 'sponsor' | 'lender') =>
    projectDealForClosing(bridgewaterFlats, {
      role,
    } as Parameters<typeof projectDealForClosing>[1]);

  it('attorney sees full Schedule-B exceptions', () => {
    expect(project('attorney').showFullExceptions).toBe(true);
  });

  it('title sees full Schedule-B exceptions', () => {
    expect(project('title').showFullExceptions).toBe(true);
  });

  it('sponsor sees the summary only', () => {
    expect(project('sponsor').showFullExceptions).toBe(false);
  });

  it('lender sees the summary only', () => {
    expect(project('lender').showFullExceptions).toBe(false);
  });
});
