// @vitest-environment jsdom
/**
 * LOIStage DS-conformance tests (REA-76).
 *
 * Asserts the DS primitive contract (Card / Badge / Button / PersonaChip /
 * EmptyState), token-only inline styles, the preserved heading role (REA-50),
 * per-persona visibility (driven only by the projection), and source-level
 * no-literal invariants. REA-90 removed LOIStage's bespoke summary strip; the
 * single authoritative summary is now LOITracker's DS MetricTile metrics row.
 */
/**
 * REA-86 — AC → asserting-section traceability.
 *
 * This PR lands the verification artifact for the REA-76 conformance (no
 * component changes). Each REA-86 acceptance criterion maps to the section(s)
 * that assert it:
 *
 *   AC1 — DS primitives (Card/Badge/Button/PersonaChip/EmptyState)  → Section A + F
 *   AC2 — no design literals (hex/rgba/px/numeric-weight)            → Section F
 *   AC3 — token-valued computed styles (font/letter-spacing tokens)  → Section B
 *   AC4 — ARIA heading preserved as native <h4> (REA-50)            → Section D
 *   AC5 — per-persona visibility driven only by the projection       → Section E + F
 *   AC6 — suite green + committed artifact                           → whole suite
 *         (after REA-90 removed the duplicate summary strip + with REA-89's
 *          §H re-theme guards: 1 expected-fail remains — the Section G
 *          MetricTile forward sensor — until LOITracker's EMD Status /
 *          Target Close columns migrate onto DS MetricTile)
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOIStage } from './LOIStage';
import { PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { projectDealForLoi } from '@/lib/projectDealForLoi';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { type Role, type Viewer } from '@/schemas/Role';

// ── Test harness: render LOIStage as an arbitrary persona ──────────────────────

const SPONSOR_PARTY = '550e8400-e29b-41d4-a716-446655440001';
const LP_PARTY = '550e8400-e29b-41d4-a716-446655440010';

function viewerFor(role: Role): Viewer {
  return { role, partyId: role === 'lp' ? LP_PARTY : SPONSOR_PARTY };
}

function renderAs(role: Role) {
  const ctx: PersonaContextType = {
    viewer: viewerFor(role),
    setRole: () => {},
    setLpPartyId: () => {},
  };
  return render(
    <PersonaContext.Provider value={ctx}>
      <LOIStage />
    </PersonaContext.Provider>,
  );
}

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/loi/LOIStage.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — A: DS primitive presence', () => {
  it('access view renders a DS Card header + PersonaChip + status Badge', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="persona-chip"]')).not.toBeNull();
    // Status pill is a DS Badge (variant outline + semantic tone).
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });

  it('footer navigation uses DS Buttons', () => {
    const { container } = renderAs('sponsor');
    const footer = container.querySelector('[data-testid="stage-footer"]')!;
    const buttons = footer.querySelectorAll('[data-slot="button"]');
    expect(buttons.length).toBe(2);
  });

  it('no-access persona renders a DS EmptyState', () => {
    const { container } = renderAs('lp');
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions (computed box-model equals real DS token values)
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — B: token assertions', () => {
  it('stage name uses DS font tokens (no raw px / numeric weight)', () => {
    const { container } = renderAs('sponsor');
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-lg)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
    expect(heading.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('status Badge resolves the signed tone via the projection status', () => {
    const { container } = renderAs('sponsor');
    const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
    // bridgewater LOI status drives the tone; assert a semantic tone is set.
    expect(badge.getAttribute('data-tone')).toMatch(/^(success|danger|warn)$/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — D: heading role preserved', () => {
  it('stage name resolves as a level-4 heading (native <h4>)', () => {
    const { getAllByRole } = renderAs('sponsor');
    const headings = getAllByRole('heading', { level: 4 });
    const stageName = headings.find((h) => /Letter of Intent/.test(h.textContent ?? ''));
    expect(stageName).toBeTruthy();
    expect(stageName!.tagName).toBe('H4');
    expect(stageName!.closest('[data-slot="card-header"]')).not.toBeNull();
  });

  it('historical IOI section title resolves as a level-4 heading', () => {
    const { getAllByRole } = renderAs('sponsor');
    const headings = getAllByRole('heading', { level: 4 });
    const sectionTitle = headings.find((h) =>
      /Historical Indications of Interest/.test(h.textContent ?? ''),
    );
    expect(sectionTitle).toBeTruthy();
    expect(sectionTitle!.tagName).toBe('H4');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// E — Per-persona visibility (projection-gated)
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — E: per-persona visibility', () => {
  for (const role of ['sponsor', 'broker', 'attorney', 'lender', 'title'] as const) {
    it(`${role}: has access — no no-access empty state, status Badge present`, () => {
      const { container } = renderAs(role);
      // The no-access EmptyState (🔒) must not appear for access roles. The
      // empty-LOI EmptyState (📄) only shows when there is no LOI; bridgewater
      // has an LOI, so for these roles no EmptyState surfaces at all.
      expect(container.querySelector('[data-slot="empty-state"]')).toBeNull();
      expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    });
  }

  it('broker: renders LOI access chrome with status badge and no no-access state', () => {
    const { container } = renderAs('broker');
    // Status badge is part of the access chrome.
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    // The no-access EmptyState (🔒) must not surface for the broker.
    expect(container.querySelector('[data-slot="empty-state"]')).toBeNull();
    // Visibility is projection-gated: the broker has LOI access.
    expect(projectDealForLoi(bridgewaterFlats, viewerFor('broker')).hasAccess).toBe(true);
  });

  it('lp: no access — DS EmptyState with "LOI Stage Not Available"', () => {
    const { container, getByText } = renderAs('lp');
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(getByText('LOI Stage Not Available')).toBeTruthy();
  });

  it('projection gates match the rendered visibility (driven by projectDealForLoi)', () => {
    expect(projectDealForLoi(bridgewaterFlats, viewerFor('sponsor')).hasAccess).toBe(true);
    expect(projectDealForLoi(bridgewaterFlats, viewerFor('lp')).hasAccess).toBe(false);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('LOIStage — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    for (const name of ['Badge', 'Button', 'Card', 'CardContent', 'CardHeader', 'EmptyState', 'PersonaChip', 'PersonaId']) {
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

  it('no bare px fontSize literals', () => {
    expect(SRC).not.toMatch(/fontSize:\s*['"][^'"]*\d+px/);
  });

  it('drops the LOI_STATUS_COLORS map (status now drives a DS Badge tone)', () => {
    expect(SRC).not.toMatch(/LOI_STATUS_COLORS/);
  });

  it('never branches visibility on viewer.role === (display-only uses are allowed)', () => {
    expect(SRC).not.toMatch(/viewer\.role\s*===/);
  });

  it('uses projectDealForLoi as the sole access gate', () => {
    expect(SRC).toMatch(/projection\.hasAccess/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor (red-on-main; the model-upgrade tripwire)
// ════════════════════════════════════════════════════════════════════════════
//
// REA-90 removed LOIStage's bespoke summary strip; the single authoritative
// summary is now LOITracker's DS MetricTile metrics row. That row already wraps
// Purchase Price + EMD in DS `MetricTile`, but the "EMD Status" and "Target
// Close" columns are still hand-rolled <div>/<span> stat columns. The DS ships
// `MetricTile` (data-slot="metric-tile") which fits them exactly — so this is a
// legitimate forward sensor, not "no primitive fits". It is EXPECTED TO FAIL on
// main and flips green when those two columns migrate onto DS MetricTile. On a
// model upgrade it runs first; a pass without regression is the adopt signal.
//
// Tracked DS-extension card: the gap is "LOITracker EMD Status / Target Close
// columns are not yet DS MetricTile-conformant"; this sensor is its in-code
// tracker. (Both columns are non-currency string values — MetricTile must
// support a plain string `value`, the actuator side of this sensor.)

describe('LOIStage — G: forward sensors', () => {
  it.fails('the EMD Status / Target Close metric columns adopt the DS MetricTile pattern', () => {
    // EXPECTED TO FAIL today: in LOITracker's metrics row the Purchase Price and
    // EMD columns already use DS MetricTile, but EMD Status and Target Close are
    // bespoke <div>/<span> stat columns. Flips green when those two migrate onto
    // DS MetricTile (count of metric-tile slots rises from 2 to >= 4).
    const { container } = renderAs('sponsor');
    const tiles = container.querySelectorAll('[data-slot="metric-tile"]');
    // Purchase Price + EMD + EMD Status + Target Close = 4 conformant tiles.
    expect(tiles.length).toBeGreaterThanOrEqual(4);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// H — Re-theme cascade safety (REA-89): the theme boundary lives ABOVE LOI
// ════════════════════════════════════════════════════════════════════════════
//
// REA-35 invariant: the [data-ds-root][data-theme] boundary is stamped ONCE on
// DealPage, and the whole subtree (LOI included) inherits the cascade. If the
// LOI subtree re-declared its own data-theme or data-ds-root it would pin a
// theme island and produce a half-dark page when the shell flips. Guard that
// the LOI subtree introduces NO such boundary attribute of its own.

describe('LOIStage — H: re-theme cascade safety (REA-89)', () => {
  it('the LOI subtree contains NO element carrying data-theme (boundary lives on DealPage)', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-theme]')).toBeNull();
  });

  it('the LOI subtree contains NO element carrying data-ds-root (no nested DS root)', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-ds-root]')).toBeNull();
  });
});
