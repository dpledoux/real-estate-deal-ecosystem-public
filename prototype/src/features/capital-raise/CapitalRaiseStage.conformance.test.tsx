// @vitest-environment jsdom
/**
 * CapitalRaiseStage DS-conformance tests (REA-54).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * The capital-raise surface consumes the design system in TWO ways, and this
 * suite asserts each with the matching technique:
 *
 *  1. DS PRIMITIVES (Card / Badge / Button / MoneyFigure) — these own their own
 *     classes and `data-slot` / `data-tone` / `data-variant` attributes. jsdom
 *     does not run CSS, so we assert on the stable contract the primitive ships
 *     (`data-slot`, `data-tone`, `classList`), NOT on computed style.
 *
 *  2. SOURCE-LEVEL INVARIANTS (static introspection) — we read each component's
 *     SOURCE and assert the load-bearing AC rules directly against the code, so
 *     a regression that reintroduces a hand-rolled helper, a hex literal, or a
 *     raw-px token-position fails here regardless of render path.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR: it asserts the leaf
 * tables wrap in a DS `[data-slot="card-content"]` scroll region (a pattern the
 * DS does not yet expose as a primitive). It is EXPECTED to fail today; when the
 * DS grows a scrollable table-surface primitive, it flips green and signals the
 * remaining table chrome can migrate off the residual inline wrapper.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LPCommitmentLedger } from './LPCommitmentLedger';
import { CapitalCallTracker } from './CapitalCallTracker';
import { OfferingDocuments } from './OfferingDocuments';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type DealCapitalCall } from '@/schemas/DealCapitalCall';
import { type OfferingDocument } from '@/schemas/OfferingDocument';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const sponsorParty: Party = {
  id: '11111111-1111-1111-1111-111111111111',
  role: 'sponsor',
  personName: 'Dana Sponsor',
  firmName: 'Apex Capital',
  email: 'dana@apex.example',
  isCoSponsor: false,
};

const lpPartyA: Party = {
  id: '22222222-2222-2222-2222-222222222222',
  role: 'lp',
  personName: 'Lee Investor',
  firmName: 'Family Office A',
  email: 'lee@familyofficea.example',
  isCoSponsor: false,
};

const lpPartyB: Party = {
  id: '33333333-3333-3333-3333-333333333333',
  role: 'lp',
  personName: 'Morgan Investor',
  firmName: 'Family Office B',
  email: 'morgan@familyofficeb.example',
  isCoSponsor: false,
};

const parties = [sponsorParty, lpPartyA, lpPartyB];

function makeCommitment(
  id: string,
  lpPartyId: string,
  amount: number,
  status: CapitalCommitment['status'],
): CapitalCommitment {
  return {
    id,
    dealId: '99999999-9999-9999-9999-999999999999',
    lpPartyId,
    committedAmount: amount,
    status,
    kycStatus: 'passed',
    capitalCalls: [],
    distributions: [],
    k1DocumentIds: [],
  };
}

const commitments: CapitalCommitment[] = [
  makeCommitment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', lpPartyA.id, 1_500_000, 'funded'),
  makeCommitment('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', lpPartyB.id, 1_000_000, 'pitched'),
];

const calls: DealCapitalCall[] = [
  {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    dealId: '99999999-9999-9999-9999-999999999999',
    callNumber: 1,
    issuedAt: '2027-01-01T00:00:00.000Z',
    dueDate: '2027-02-01T00:00:00.000Z',
    amountPerLp: 250_000,
    recipientLpIds: [lpPartyA.id],
    status: 'pending',
  },
  {
    id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
    dealId: '99999999-9999-9999-9999-999999999999',
    callNumber: 2,
    issuedAt: '2027-03-01T00:00:00.000Z',
    dueDate: '2027-04-01T00:00:00.000Z',
    amountPerLp: 100_000,
    recipientLpIds: [lpPartyA.id],
    status: 'paid',
    paidAt: '2027-03-15T00:00:00.000Z',
  },
];

const documents: OfferingDocument[] = [
  {
    id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    dealId: '99999999-9999-9999-9999-999999999999',
    name: 'Private Placement Memorandum',
    type: 'ppm',
    uploadedAt: '2027-01-01T00:00:00.000Z',
    uploadedByPartyId: sponsorParty.id,
    sizeKb: 2048,
    isCurrentVersion: true,
    version: 'v1',
    requiresESign: false,
  },
  {
    id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
    dealId: '99999999-9999-9999-9999-999999999999',
    name: 'Subscription Agreement',
    type: 'subscription-agreement',
    uploadedAt: '2027-01-02T00:00:00.000Z',
    uploadedByPartyId: sponsorParty.id,
    sizeKb: 512,
    isCurrentVersion: true,
    version: 'v1',
    requiresESign: true,
  },
];

// ── 1. DS primitive presence (jsdom) ──────────────────────────────────────────

describe('capital-raise — DS primitive conformance (data-slot)', () => {
  it('LPCommitmentLedger renders Card + Badge + MoneyFigure slots', () => {
    const { container } = render(
      <LPCommitmentLedger
        commitments={commitments}
        parties={parties}
        targetEquityRaise={5_000_000}
        canSeeFullLedger
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(
      container.querySelector('[data-slot="money-figure"]'),
    ).not.toBeNull();
  });

  it('CapitalCallTracker renders Card + Badge + Button + MoneyFigure slots', () => {
    const { container } = render(
      <CapitalCallTracker
        calls={calls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
    expect(
      container.querySelector('[data-slot="money-figure"]'),
    ).not.toBeNull();
  });

  it('OfferingDocuments renders Card + Badge + Button slots', () => {
    const { container } = render(
      <OfferingDocuments
        documents={documents}
        canSponsorAct
        canLpAct={false}
      />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
  });
});

// ── 2. Status / type cells carry DS tones ─────────────────────────────────────

describe('capital-raise — Badge tone conformance', () => {
  it('ledger status cells use only DS semantic/persona tones', () => {
    const { container } = render(
      <LPCommitmentLedger
        commitments={commitments}
        parties={parties}
        targetEquityRaise={5_000_000}
        canSeeFullLedger
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map(
      (el) => el.getAttribute('data-tone'),
    );
    expect(tones.length).toBeGreaterThan(0);
    const allowed = new Set([
      'success',
      'danger',
      'info',
      'warn',
      'investor',
    ]);
    tones.forEach((tone) => expect(allowed.has(tone ?? '')).toBe(true));
    // 'funded' → success, 'pitched' → warn.
    expect(tones).toContain('success');
    expect(tones).toContain('warn');
  });

  it('capital-call status cells map pending→info, paid→success', () => {
    const { container } = render(
      <CapitalCallTracker
        calls={calls}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map(
      (el) => el.getAttribute('data-tone'),
    );
    expect(tones).toContain('info');
    expect(tones).toContain('success');
  });

  it('AC4: withdrawn commitment renders danger tone', () => {
    const withdrawn = makeCommitment(
      '44444444-4444-4444-4444-444444444444',
      lpPartyA.id,
      750_000,
      'withdrawn',
    );
    const { container } = render(
      <LPCommitmentLedger
        commitments={[withdrawn]}
        parties={parties}
        targetEquityRaise={5_000_000}
        canSeeFullLedger
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map(
      (el) => el.getAttribute('data-tone'),
    );
    expect(tones).toContain('danger');
  });

  it('AC4: overdue capital call renders danger tone', () => {
    const overdue: DealCapitalCall = {
      id: '55555555-5555-5555-5555-555555555555',
      dealId: '99999999-9999-9999-9999-999999999999',
      callNumber: 3,
      issuedAt: '2027-01-01T00:00:00.000Z',
      dueDate: '2027-02-01T00:00:00.000Z',
      amountPerLp: 300_000,
      recipientLpIds: [lpPartyA.id],
      status: 'overdue',
    };
    const { container } = render(
      <CapitalCallTracker
        calls={[overdue]}
        parties={parties}
        canSponsorAct
        canLpAct={false}
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map(
      (el) => el.getAttribute('data-tone'),
    );
    expect(tones).toContain('danger');
  });

  it('offering-doc type cells use persona tones (attorney/sponsor)', () => {
    const { container } = render(
      <OfferingDocuments
        documents={documents}
        canSponsorAct
        canLpAct={false}
      />,
    );
    const tones = Array.from(container.querySelectorAll('[data-tone]')).map(
      (el) => el.getAttribute('data-tone'),
    );
    expect(tones).toContain('attorney');
    expect(tones).toContain('sponsor');
  });
});

// ── 3. Behavioral parity (sponsor vs LP) ──────────────────────────────────────

describe('capital-raise — behavioral parity across projections', () => {
  it('sponsor ledger shows all LP rows + a total row', () => {
    const { container, getByText } = render(
      <LPCommitmentLedger
        commitments={commitments}
        parties={parties}
        targetEquityRaise={5_000_000}
        canSeeFullLedger
      />,
    );
    expect(getByText('Lee Investor')).toBeTruthy();
    expect(getByText('Morgan Investor')).toBeTruthy();
    // Total row (Sponsor view only) lives in a <tfoot>.
    const tfoot = container.querySelector('tfoot');
    expect(tfoot).not.toBeNull();
    expect(within(tfoot as HTMLElement).getByText('Total Committed')).toBeTruthy();
  });

  it('LP ledger shows the aggregate banner and no total row', () => {
    // LP view: own row only + aggregate banner, no tfoot total.
    const { container, getByText } = render(
      <LPCommitmentLedger
        commitments={[commitments[0]!]}
        parties={[sponsorParty, lpPartyA]}
        targetEquityRaise={5_000_000}
        canSeeFullLedger={false}
      />,
    );
    expect(getByText('Total Raise Progress')).toBeTruthy();
    expect(container.querySelector('tfoot')).toBeNull();
  });
});

// ── 4. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve sources from the package root.

const DIR = 'src/features/capital-raise';
const read = (f: string) =>
  readFileSync(resolve(process.cwd(), DIR, f), 'utf-8');

/** Strip block + line comments so source-scans target CODE, not prose. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const STAGE_SRC = read('CapitalRaiseStage.tsx');
const TRACKER_SRC = read('CapitalCallTracker.tsx');
const LEDGER_SRC = read('LPCommitmentLedger.tsx');
const DOCS_SRC = read('OfferingDocuments.tsx');

const STAGE_CODE = stripComments(STAGE_SRC);
const TRACKER_CODE = stripComments(TRACKER_SRC);
const LEDGER_CODE = stripComments(LEDGER_SRC);
const DOCS_CODE = stripComments(DOCS_SRC);

const ALL_SOURCES: Array<[string, string]> = [
  ['CapitalRaiseStage', STAGE_SRC],
  ['CapitalCallTracker', TRACKER_SRC],
  ['LPCommitmentLedger', LEDGER_SRC],
  ['OfferingDocuments', DOCS_SRC],
];

describe('capital-raise — source-level AC invariants', () => {
  // ── AC1: every component imports DS primitives ──────────────────────────────
  it('AC1: all four components import from @rede/design-system', () => {
    for (const [name, src] of ALL_SOURCES) {
      expect(src, name).toMatch(/from '@rede\/design-system'/);
    }
  });

  // ── AC6: UI primitives come ONLY from the design system ─────────────────────
  // No off-system component libraries (shadcn, local ui/, headless kits). The DS
  // is the single source of visual truth; importing a card/badge/button from
  // anywhere else is an off-system component and must fail here.
  it('AC6: no off-system UI primitive imports (DS is the only source)', () => {
    const FORBIDDEN_IMPORT =
      /from\s+'(@\/components\/ui|@radix-ui|@\/ui|shadcn|lucide-react)/;
    for (const [name, code] of [
      ['CapitalRaiseStage', STAGE_CODE],
      ['CapitalCallTracker', TRACKER_CODE],
      ['LPCommitmentLedger', LEDGER_CODE],
      ['OfferingDocuments', DOCS_CODE],
    ] as Array<[string, string]>) {
      expect(code, name).not.toMatch(FORBIDDEN_IMPORT);
    }
  });

  // ── AC1: the DS primitives are the components actually used ──────────────────
  // Beyond importing the DS, each component must RENDER the DS primitive (JSX),
  // so a regression that re-imports Card but quietly hand-rolls a styled <div>
  // card surface is caught.
  it('AC1: DS Card/Badge/Button are imported AND used in JSX', () => {
    // Each leaf wraps its table in a DS <Card>.
    for (const [name, src] of [
      ['CapitalCallTracker', TRACKER_SRC],
      ['LPCommitmentLedger', LEDGER_SRC],
      ['OfferingDocuments', DOCS_SRC],
    ] as Array<[string, string]>) {
      expect(src, name).toMatch(/import\s*\{[^}]*\bCard\b[^}]*\}\s*from\s*'@rede\/design-system'/);
      expect(src, name).toMatch(/<Card[\s/>]/);
      expect(src, name).toMatch(/<Badge[\s/>]/);
    }
    // Tracker + Docs expose DS Buttons for actions.
    expect(TRACKER_SRC).toMatch(/<Button[\s/>]/);
    expect(DOCS_SRC).toMatch(/<Button[\s/>]/);
  });

  // ── AC2: no hex color literals ──────────────────────────────────────────────
  it('AC2: no hex color literals (excluding &#NNN; char refs)', () => {
    for (const [name, src] of ALL_SOURCES) {
      const hexColors =
        src.match(
          /(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g,
        ) ?? [];
      expect(hexColors, name).toEqual([]);
    }
  });

  // ── AC2: design-token positions use var() tokens, never raw px ──────────────
  it('AC2: fontSize/fontWeight/letterSpacing/gap/padding use tokens, not raw px', () => {
    // Heading sizes above the DS scale (no token > 13px exists) are explicitly
    // out of scope — the same carve-out the CapitalWaterfall/AMExitStage
    // migrations use for page-title literals. Any such literal is annotated in
    // source and excluded here; everything else must be a var(--token).
    const ALLOWED_RAW = new Set(["fontSize: '16px'"]);
    const tokenProps = ['fontSize', 'fontWeight', 'letterSpacing', 'gap', 'padding'];
    for (const [name, src] of ALL_SOURCES) {
      const offenders: string[] = [];
      for (const prop of tokenProps) {
        const re = new RegExp(`${prop}:\\s*'([^']*)'`, 'g');
        let m: RegExpExecArray | null;
        while ((m = re.exec(src)) !== null) {
          const value = m[1];
          const decl = `${prop}: '${value}'`;
          if (
            value !== undefined &&
            /\d+px/.test(value) &&
            !ALLOWED_RAW.has(decl)
          ) {
            offenders.push(decl);
          }
        }
      }
      expect(offenders, name).toEqual([]);
    }
  });

  // ── AC5: local money/percent reimplementations removed ──────────────────────
  it('AC5: no local formatUSD / formatPct function declarations remain', () => {
    for (const [name, src] of ALL_SOURCES) {
      expect(src, name).not.toMatch(/function\s+formatUSD\b/);
      expect(src, name).not.toMatch(/function\s+formatPct\b/);
    }
    // Ledger interpolates strings via lib/format, renders via MoneyFigure.
    expect(LEDGER_SRC).toMatch(/from '@\/lib\/format'/);
    expect(LEDGER_SRC).toMatch(/\bMoneyFigure\b/);
    expect(TRACKER_SRC).toMatch(/\bMoneyFigure\b/);
  });

  // ── AC7: viewer.role is only ever a resolvePersonaLabel argument ────────────
  it('AC7: viewer.role appears ONLY as resolvePersonaLabel(viewer.role)', () => {
    // Leaf components must never reference the viewer at all (projection-gated).
    // Scan CODE (comments stripped) so JSDoc prose like "does not branch on
    // viewer.role" is not a false positive.
    for (const [name, code] of [
      ['CapitalCallTracker', TRACKER_CODE],
      ['LPCommitmentLedger', LEDGER_CODE],
      ['OfferingDocuments', DOCS_CODE],
    ] as Array<[string, string]>) {
      expect(code, name).not.toMatch(/\bviewer\b/);
    }
    // The stage may read viewer.role, but ONLY inside resolvePersonaLabel(...).
    const roleRefs = STAGE_CODE.match(/viewer\s*\.\s*role/g) ?? [];
    expect(roleRefs.length).toBeGreaterThan(0);
    const labelledRefs =
      STAGE_CODE.match(/resolvePersonaLabel\(\s*viewer\s*\.\s*role\s*\)/g) ?? [];
    // Every viewer.role reference is wrapped in resolvePersonaLabel.
    expect(labelledRefs.length).toBe(roleRefs.length);
  });

  // ── tab nav uses the DS tab Button variant with aria-selected ───────────────
  it('stage tab nav uses Button variant="tab" with aria-selected', () => {
    expect(STAGE_SRC).toMatch(/variant="tab"/);
    expect(STAGE_SRC).toMatch(/aria-selected=/);
  });
});

// ── 5. Forward sensor (seeded failing test) ───────────────────────────────────

describe('capital-raise — forward DS-extension sensor', () => {
  it.fails(
    'leaf tables wrap in a DS card-content scroll region (sensor for future DS table primitive)',
    () => {
      // EXPECTED TO FAIL today: the table still sits directly inside the Card as
      // a raw <table>, with the horizontal-scroll wrapper folded into the Card's
      // `overflow-hidden`. When the DS exposes a scrollable table-surface
      // primitive ([data-slot="card-content"] with overflow), the leaf migrates
      // and this flips green.
      const { container } = render(
        <CapitalCallTracker
          calls={calls}
          parties={parties}
          canSponsorAct
          canLpAct={false}
        />,
      );
      expect(
        container.querySelector('[data-slot="card-content"]'),
      ).not.toBeNull();
    },
  );
});

// ── 6. REA-57 — OfferingDocuments DS conformance ──────────────────────────────
//
// Proves each REA-57 acceptance criterion: the empty state is a DS <EmptyState>,
// the heading keeps its ARIA role via native <h3 data-slot="card-title">, the
// redundant dot-indicator column is gone (status survives as a success Badge),
// and the LP-note / E-Sign / Set-Active controls stay correctly gated.

describe('OfferingDocuments — REA-57 DS conformance', () => {
  // Reuse the package-root source already loaded as DOCS_SRC / DOCS_CODE.

  // Two docs: one current (no e-sign) + one NON-current that requires e-sign,
  // so Set-Active (needs isCurrentVersion=false) and E-Sign (needs
  // requiresESign=true) gating can both be exercised.
  const sampleDocs: OfferingDocument[] = [
    {
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      dealId: '99999999-9999-9999-9999-999999999999',
      name: 'Private Placement Memorandum',
      type: 'ppm',
      uploadedAt: '2027-01-01T00:00:00.000Z',
      uploadedByPartyId: sponsorParty.id,
      sizeKb: 2048,
      isCurrentVersion: true,
      version: 'v2',
      requiresESign: false,
    },
    {
      id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
      dealId: '99999999-9999-9999-9999-999999999999',
      name: 'Subscription Agreement',
      type: 'subscription-agreement',
      uploadedAt: '2027-01-02T00:00:00.000Z',
      uploadedByPartyId: sponsorParty.id,
      sizeKb: 512,
      isCurrentVersion: false,
      version: 'v1',
      requiresESign: true,
    },
  ];

  // ── Source-scan assertions ──────────────────────────────────────────────────

  it('AC1(source): imports EmptyState from DS and uses it in JSX', () => {
    expect(DOCS_SRC).toMatch(
      /import\s*\{[^}]*\bEmptyState\b[^}]*\}\s*from\s*'@rede\/design-system'/,
    );
    expect(DOCS_SRC).toMatch(/<EmptyState[\s/>]/);
  });

  it('AC2(source): heading is a native <h3> carrying data-slot="card-title"', () => {
    expect(DOCS_CODE).toMatch(/<h3[^>]*data-slot="card-title"/);
  });

  it('AC3(source): no dot indicators or currentDot/notCurrentDot styles', () => {
    // No filled/empty circle char-refs, no dot-style keys.
    expect(DOCS_CODE).not.toMatch(/&#11044;|&#9679;|&#9675;|○|currentDot|notCurrentDot/);
    // No "Current" column header (the dot column header is gone).
    expect(DOCS_CODE).not.toMatch(/<th[^>]*>\s*Current\s*<\/th>/);
    // Status still lives on a success Badge inside the Version cell.
    expect(DOCS_CODE).toMatch(/<Badge\s+tone="success"\s*>\s*current\s*<\/Badge>/);
  });

  it('AC7(source): no viewer reference in source', () => {
    expect(DOCS_CODE).not.toMatch(/\bviewer\b/);
  });

  // ── Render assertions ───────────────────────────────────────────────────────

  it('AC1(render): empty state renders DS EmptyState slot with the message', () => {
    const { container, getByText } = render(
      <OfferingDocuments documents={[]} canSponsorAct canLpAct={false} />,
    );
    expect(
      container.querySelector('[data-slot="empty-state"]'),
    ).not.toBeNull();
    expect(getByText('No offering documents available yet.')).toBeTruthy();
  });

  it('AC2(render): heading resolves by role and is an <h3>', () => {
    const { getByRole } = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct canLpAct={false} />,
    );
    const heading = getByRole('heading', { name: /Offering Documents/i });
    expect(heading).toBeTruthy();
    expect(heading.tagName).toBe('H3');
  });

  it('AC3(render): current-version Badge still renders after dot-column removal', () => {
    const { container, getAllByText } = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct canLpAct={false} />,
    );
    // The "current" status survives as a DS success Badge.
    const badge = container.querySelector('[data-slot="badge"][data-tone="success"]');
    expect(badge).not.toBeNull();
    expect(badge?.textContent).toMatch(/current/i);
    // And no standalone dot-indicator column header exists.
    const headers = Array.from(container.querySelectorAll('th')).map(
      (th) => th.textContent?.trim(),
    );
    expect(headers).not.toContain('Current');
    expect(getAllByText('current').length).toBeGreaterThan(0);
  });

  // NOTE: RTL's bound queries scope to baseElement (document.body), shared
  // across renders in one test. We scope to each render's `container` via
  // within(...) so a prior render's DOM can't satisfy a later negative query.

  it('AC4: LP note visible only when canLpAct=true', () => {
    const lp = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct={false} canLpAct />,
    );
    expect(
      within(lp.container).queryByText(/require your signature/i),
    ).not.toBeNull();

    const nonLp = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct canLpAct={false} />,
    );
    expect(
      within(nonLp.container).queryByText(/require your signature/i),
    ).toBeNull();
  });

  it('AC5: E-Sign button requires requiresESign=true AND canLpAct=true', () => {
    // The LP view only shows CURRENT-version docs, so the e-sign doc must be
    // current to be visible to an LP. Scope to the table region: the LP note
    // (a sibling <p> outside the Card) legitimately mentions "E-Sign", so we
    // assert on the E-Sign CONTROL (a Button-as-link in <table>), not the substring.
    const eSignDocs: OfferingDocument[] = [
      { ...sampleDocs[1]!, isCurrentVersion: true, requiresESign: true },
    ];
    const eSignControl = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('table a, table button')).find((el) =>
        /E-Sign/i.test(el.textContent ?? ''),
      ) ?? null;

    // canLpAct=true + a (current) doc with requiresESign=true → E-Sign present.
    const lp = render(
      <OfferingDocuments documents={eSignDocs} canSponsorAct={false} canLpAct />,
    );
    expect(eSignControl(lp.container)).not.toBeNull();

    // canLpAct=false (sponsor) → E-Sign control absent even though a doc requires it.
    const nonLp = render(
      <OfferingDocuments documents={eSignDocs} canSponsorAct canLpAct={false} />,
    );
    expect(eSignControl(nonLp.container)).toBeNull();

    // canLpAct=true but NO doc requires e-sign → E-Sign control absent.
    const noESignDocs = eSignDocs.map((d) => ({ ...d, requiresESign: false }));
    const lpNoESign = render(
      <OfferingDocuments documents={noESignDocs} canSponsorAct={false} canLpAct />,
    );
    expect(eSignControl(lpNoESign.container)).toBeNull();
  });

  it('AC6: Set Active requires isCurrentVersion=false AND canSponsorAct=true', () => {
    // Sponsor + a non-current doc → Set Active present (sampleDocs[1] is non-current).
    const sponsor = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct canLpAct={false} />,
    );
    expect(within(sponsor.container).queryByText(/Set Active/i)).not.toBeNull();

    // canSponsorAct=false → Set Active absent.
    const nonSponsor = render(
      <OfferingDocuments documents={sampleDocs} canSponsorAct={false} canLpAct />,
    );
    expect(within(nonSponsor.container).queryByText(/Set Active/i)).toBeNull();

    // Sponsor but all docs current → Set Active absent.
    const allCurrent = sampleDocs.map((d) => ({ ...d, isCurrentVersion: true }));
    const sponsorAllCurrent = render(
      <OfferingDocuments documents={allCurrent} canSponsorAct canLpAct={false} />,
    );
    expect(
      within(sponsorAllCurrent.container).queryByText(/Set Active/i),
    ).toBeNull();
  });
});
