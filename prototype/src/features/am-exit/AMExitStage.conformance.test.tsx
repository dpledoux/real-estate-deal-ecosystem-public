// @vitest-environment jsdom
/**
 * AMExitStage DS-conformance tests (REA-71).
 *
 * Asserts the DS primitive contract (Card / PersonaChip / EmptyState /
 * MetricTile), token-only inline styles, the preserved heading role (REA-50),
 * per-persona visibility (driven only by the projection), and source-level
 * no-literal invariants. The tab bar stays bespoke (no DS Tabs in the barrel) —
 * section G seeds the forward sensor.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AMExitStage } from './AMExitStage';
import { PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { projectDealForAMExit } from '@/lib/projectDealForAMExit';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { type Role, type Viewer } from '@/schemas/Role';

// ── Test harness: render AMExitStage as an arbitrary persona ───────────────────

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
      <AMExitStage />
    </PersonaContext.Provider>,
  );
}

const SRC = readFileSync(
  resolve(process.cwd(), 'src/features/am-exit/AMExitStage.tsx'),
  'utf8',
);

// ════════════════════════════════════════════════════════════════════════════
// A — DS primitive presence
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — A: DS primitive presence', () => {
  it('sponsor view renders a DS Card header + PersonaChip', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="persona-chip"]')).not.toBeNull();
  });

  it('no-access persona renders a DS EmptyState', () => {
    const { container } = renderAs('broker');
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// B — Token assertions + no-literal guards
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — B: token assertions', () => {
  it('stage name uses DS font tokens (no raw px / numeric weight)', () => {
    const { container } = renderAs('sponsor');
    const heading = container.querySelector('[data-slot="card-title"]') as HTMLElement;
    expect(heading.style.fontSize).toBe('var(--font-size-lg)');
    expect(heading.style.fontWeight).toBe('var(--font-weight-bold)');
    expect(heading.style.fontSize).not.toMatch(/^\d+px$/);
    expect(heading.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('tab buttons use DS font + spacing tokens (no raw px)', () => {
    const { container } = renderAs('sponsor');
    const tab = container.querySelector('[role="tab"]') as HTMLElement;
    expect(tab.style.fontSize).toBe('var(--font-size-base)');
    expect(tab.style.padding).toBe('var(--spacing-sm) var(--spacing-md)');
    expect(tab.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('active tab keeps the accent token (no hex)', () => {
    const { container } = renderAs('sponsor');
    const activeTab = container.querySelector('[role="tab"][aria-selected="true"]') as HTMLElement;
    expect(activeTab.style.color).toBe('var(--color-accent)');
    expect(activeTab.style.color).not.toMatch(/^#/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// D — ARIA heading preservation (REA-50)
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — D: heading role preserved', () => {
  it('stage name resolves as a level-4 heading (native <h4>)', () => {
    const { getAllByRole } = renderAs('sponsor');
    const headings = getAllByRole('heading', { level: 4 });
    const stageName = headings.find((h) => /Asset Management \+ Exit/.test(h.textContent ?? ''));
    expect(stageName).toBeTruthy();
    expect(stageName!.tagName).toBe('H4');
    expect(stageName!.closest('[data-slot="card-header"]')).not.toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// E — Per-persona visibility (projection-gated)
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — E: per-persona visibility', () => {
  it('sponsor: full access, all three tabs, no no-access empty state', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-slot="empty-state"]')).toBeNull();
    const tabs = container.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(3);
  });

  it('lp: persona chip is toned via the DS `lp` token (data-tone="lp")', () => {
    // REA-85: lp is a first-class DS persona tone — the chip carries
    // data-tone="lp", not the legacy investor-tone workaround.
    const { container } = renderAs('lp');
    const chip = container.querySelector('[data-slot="persona-chip"]') as HTMLElement;
    expect(chip).not.toBeNull();
    expect(chip.getAttribute('data-tone')).toBe('lp');
    expect(chip.getAttribute('data-persona')).toBe('lp');
    expect(chip.textContent).toBe('LP Investor');
  });

  it('lp: LP summary card present (MetricTile), distributions tab only', () => {
    const { container, getByText } = renderAs('lp');
    expect(getByText('LP Investor Summary')).toBeTruthy();
    // LP summary uses DS MetricTile for the numeric metrics.
    expect(container.querySelector('[data-slot="metric-tile"]')).not.toBeNull();
    // Only a single tab (Distributions) is available to LP.
    const tabs = container.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(1);
    expect(tabs[0]?.textContent).toBe('Distributions');
    // No covenant / exit / NOI content surfaces for LP.
    expect(container.querySelector('[data-slot="empty-state"]')).toBeNull();
  });

  for (const role of ['broker', 'lender', 'attorney', 'title'] as const) {
    it(`${role}: no access — DS EmptyState with "Not Available"`, () => {
      const { container, getByText } = renderAs(role);
      expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
      expect(getByText('Not Available')).toBeTruthy();
    });
  }

  it('projection gates match the rendered visibility (driven by projectDealForAMExit)', () => {
    expect(projectDealForAMExit(bridgewaterFlats, viewerFor('sponsor')).hasAccess).toBe(true);
    expect(projectDealForAMExit(bridgewaterFlats, viewerFor('lp')).lpSummary).not.toBeUndefined();
    expect(projectDealForAMExit(bridgewaterFlats, viewerFor('broker')).hasAccess).toBe(false);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// F — Source-level static invariants
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — F: source-level invariants', () => {
  it('imports DS primitives from @rede/design-system', () => {
    expect(SRC).toMatch(/from '@rede\/design-system'/);
    // REA-85: `PersonaId` was only imported for the lp→investor resolver; with
    // `lp` now a first-class DS persona, that import + helper are gone.
    for (const name of ['Card', 'CardContent', 'CardHeader', 'EmptyState', 'MetricTile', 'PersonaChip']) {
      expect(SRC, name).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  it('has no lp→investor persona resolver workaround (REA-85)', () => {
    expect(SRC).not.toMatch(/resolvePersonaId|resolvePersonaTone/);
    expect(SRC).not.toMatch(/\bPersonaId\b/);
    expect(SRC).not.toMatch(/lp[^]*?investor|investor[^]*?lp/);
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

  it('derives LP view from projection shape, not viewer.role (REA-69 §5)', () => {
    expect(SRC).toMatch(/projection\.lpSummary\s*!==\s*undefined/);
  });

  it('never branches visibility on viewer.role === (display-only uses are allowed)', () => {
    expect(SRC).not.toMatch(/viewer\.role\s*===/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// G — Forward DS-extension sensor
// ════════════════════════════════════════════════════════════════════════════

describe('AMExitStage — G: forward sensor', () => {
  it.fails('tab bar uses a DS [data-slot="tabs"] primitive', () => {
    // EXPECTED TO FAIL today: the DS barrel exports no Tabs primitive, so the tab
    // bar stays a bespoke (but tokenized) role="tab" group. Flips green when the
    // DS grows a Tabs primitive and the bar migrates onto it.
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-slot="tabs"]')).not.toBeNull();
  });
});
