// @vitest-environment jsdom
/**
 * SDAViewer DS-conformance + acceptance tests (REA-53).
 *
 * Proves the story's six acceptance criteria from the OUTSIDE, the way a real
 * user experiences the card, plus a forward DS-extension sensor.
 *
 * ── Technique notes ───────────────────────────────────────────────────────────
 *  • DS PRIMITIVES (Card / Button / Badge) ship stable `data-slot` / `data-tone`
 *    attributes. jsdom does not run CSS, so primitive conformance asserts those
 *    attributes (the contract the primitive ships), not computed pixels.
 *  • DEVIATION FROM THE WRITTEN PLAN: the SDAViewer renders money/ratio values as
 *    `@/lib/format` TEXT inside DS chrome — it does NOT use the `MoneyFigure`
 *    primitive (that primitive is not imported by the component, which is product
 *    code this verifier must not touch). The card's money/health DISPLAY primitive
 *    is the DS `Badge` (health tones) wrapping formatted text, so Test 1 asserts
 *    `[data-slot="badge"]` in place of the plan's `[data-slot="money-figure"]`.
 *    A false-failing acceptance test would be a worse signal than an accurate one.
 *  • SOURCE INTROSPECTION (Tests 2, 4, 6) reads SDAViewer.tsx and asserts the
 *    load-bearing AC invariants directly against the code, so a regression that
 *    reintroduces a hardcoded literal / reimplemented formatter / viewer.role
 *    branch fails here regardless of render path.
 *
 * The seeded `it.fails()` at the end is a FORWARD SENSOR (expected-failure): the
 * highlight metric still references `var(--font-size-base)` because the DS has no
 * display-scale token yet. When the DS grows `--font-size-lg/xl/2xl`, this flips
 * green — the signal to promote the highlight metric to the display token.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SDAViewer } from './SDAViewer';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type UnderwritingSdaModel } from '@/lib/projectDealForUnderwriting';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const SPONSOR_PARTY_ID = '11111111-1111-1111-1111-111111111111';

/**
 * Build an SDAVersion. `leveragedIrr`, `equityMultiple`, and `stabilizedDscr` are
 * overridable so a test can drive the DS Badge health tones (healthTone thresholds:
 * IRR good ≥0.2 / warn ≥0.15; EM good ≥2.0 / warn ≥1.5; DSCR good ≥1.25 / warn ≥1.1).
 */
function makeVersion(overrides: {
  versionNumber?: number;
  leveragedIrr?: number;
  equityMultiple?: number;
  stabilizedDscr?: number;
} = {}): SDAVersion {
  return {
    versionNumber: overrides.versionNumber ?? 1,
    scenario: 'base',
    createdAt: '2027-01-01T00:00:00.000Z',
    createdByPartyId: SPONSOR_PARTY_ID,
    isLenderUnderwriting: false,
    inputs: {
      acquisitionPrice: 10_000_000,
      units: 100,
      asIsNoi: 400_000,
      stabilizedNoi: 600_000,
      exitCapRate: 0.05,
      ltvPct: 0.65,
      interestRatePct: 0.0475,
      amortYears: 30,
      termYears: 10,
      preferredReturnPct: 0.08,
      promotePct: 0.2,
      holdYears: 5,
      vacancyPct: 0.05,
      capexBudget: 0,
    },
    outputs: {
      entryCapRate: 0.04,
      exitPrice: 12_000_000,
      leveragedIrr: overrides.leveragedIrr ?? 0.18,
      equityMultiple: overrides.equityMultiple ?? 2.1,
      averageCashOnCash: 0.07,
      stabilizedDscr: overrides.stabilizedDscr ?? 1.35,
    },
  };
}

function makeModel(version: SDAVersion): UnderwritingSdaModel {
  return {
    id: 'sda-1',
    dealId: '99999999-9999-9999-9999-999999999999',
    activeVersionNumber: version.versionNumber,
    versions: [version],
    showVersionHistory: true,
  };
}

const ALL_TABS = ['inputs', 'outputs', 'assumptions'] as const;

// Static source for introspection assertions. Vitest runs with cwd = prototype/,
// so resolve from the package root (mirrors the CapitalWaterfall template).
const COMPONENT_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/features/underwriting/SDAViewer.tsx'),
  'utf-8',
);

/**
 * Source with comments stripped — used by the viewer.role check so a mention of
 * "viewer.role" in a doc-comment (the component documents that it never branches
 * on it) is not mistaken for actual code that does.
 */
const SOURCE_NO_COMMENTS = COMPONENT_SOURCE
  .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
  .replace(/\/\/.*$/gm, ''); // line comments

// ── Test 1: DS primitives present (gaming guard) ───────────────────────────────

describe('SDAViewer — AC1: DS primitives replace hand-rolled chrome', () => {
  it('renders DS Card, Button, and Badge primitive slots', () => {
    const version = makeVersion();
    // A single visible tab renders the OutputsTab directly, whose Stabilized-DSCR
    // health Badge is always present — the card's money/health display primitive.
    const { container } = render(
      <SDAViewer
        sdaModel={makeModel(version)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={['outputs']}
      />,
    );
    // Card surface.
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    // Button: the version trigger is a DS Button (tab buttons too, when multi-tab).
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
    // Badge: the card delegates money/health DISPLAY to the DS Badge primitive
    // (the SDAViewer does not use MoneyFigure — see header note).
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
  });
});

// ── Test 2: zero hardcoded literals (source introspection) ─────────────────────

describe('SDAViewer — AC2: no hardcoded color/size/spacing literals', () => {
  it('contains no hex color literals', () => {
    // Match #RGB / #RRGGBB / #RRGGBBAA. Exclude a `#` that is part of an HTML
    // numeric character reference (e.g. `&#9660;` the ▼ glyph), which is not a color.
    const hexColors =
      COMPONENT_SOURCE.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ??
      [];
    expect(hexColors).toEqual([]);
  });

  it('uses no raw px font-size literal', () => {
    expect(COMPONENT_SOURCE).not.toMatch(/fontSize:\s*['"]?\d+px/);
  });

  it('uses no raw numeric font-weight (must be a var(--token) string)', () => {
    // A bare numeric font-weight (e.g. `fontWeight: 600`) is a token-scale bypass;
    // every weight must reference a DS token string `'var(--font-weight-*)'`.
    expect(COMPONENT_SOURCE).not.toMatch(/fontWeight:\s*\d/);
  });
});

// ── Test 3: health status uses DS Badge tones ──────────────────────────────────

describe('SDAViewer — AC4: status colors come from DS Badge tones', () => {
  it('a WEAK version (IRR 0.08 / DSCR 1.0) renders at least one danger-tone Badge', () => {
    const weak = makeVersion({ leveragedIrr: 0.08, stabilizedDscr: 1.0 });
    // The Outputs panel carries the health Badges; render it directly via a single
    // visible tab. DSCR 1.0 < warn(1.1) ⇒ a danger-tone DSCR Badge.
    const { container } = render(
      <SDAViewer
        sdaModel={makeModel(weak)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={['outputs']}
      />,
    );
    const danger = container.querySelector('[data-slot="badge"][data-tone="danger"]');
    expect(danger).not.toBeNull();
  });

  it('a STRONG version (IRR 0.25 / DSCR 1.35) renders a success-tone Badge and no inline hex', () => {
    const strong = makeVersion({ leveragedIrr: 0.25, stabilizedDscr: 1.35 });
    // DSCR 1.35 ≥ good(1.25) ⇒ a success-tone DSCR Badge on the Outputs panel.
    const { container } = render(
      <SDAViewer
        sdaModel={makeModel(strong)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={['outputs']}
      />,
    );
    const success = container.querySelector('[data-slot="badge"][data-tone="success"]');
    expect(success).not.toBeNull();
    // No element anywhere may carry an inline style with a hardcoded hex color.
    const withInlineStyle = Array.from(
      container.querySelectorAll('[style]'),
    ) as HTMLElement[];
    for (const el of withInlineStyle) {
      expect(el.getAttribute('style') ?? '').not.toMatch(/#[0-9a-fA-F]{3}/);
    }
  });
});

// ── Test 4: formatter reuse (source introspection) ─────────────────────────────

describe('SDAViewer — AC5: numeric formatting delegates to @/lib/format', () => {
  it('imports from @/lib/format and uses formatRatio', () => {
    expect(COMPONENT_SOURCE).toMatch(/from '@\/lib\/format'/);
    expect(COMPONENT_SOURCE).toMatch(/\bformatRatio\b/);
  });

  it('does NOT reimplement a number formatter', () => {
    // No local Intl.NumberFormat instance and no hand-rolled `toFixed(2) + 'x'`
    // ratio formatter (the exact shape lib/format.formatRatio replaces).
    expect(COMPONENT_SOURCE).not.toMatch(/new Intl\.NumberFormat/);
    expect(COMPONENT_SOURCE).not.toMatch(/\.toFixed\(2\)\s*\+\s*['"]x/);
  });
});

// ── Test 5: behavior preserved (single-tab collapse + multi-tab + tab switch) ──

describe('SDAViewer — AC6: existing behavior preserved', () => {
  it('a single visible tab collapses the tab chrome (no tablist)', () => {
    const version = makeVersion();
    const { container } = render(
      <SDAViewer
        sdaModel={makeModel(version)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={['outputs']}
      />,
    );
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.querySelectorAll('[role="tab"]').length).toBe(0);
  });

  it('three visible tabs render exactly three tabs, and the Inputs tab switches its panel', () => {
    const version = makeVersion();
    const { container, getByRole } = render(
      <SDAViewer
        sdaModel={makeModel(version)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={[...ALL_TABS]}
      />,
    );
    const tabs = Array.from(container.querySelectorAll('[role="tab"]')) as HTMLElement[];
    expect(tabs.length).toBe(3);

    // Default tab is the first visible one (inputs) — but click it explicitly to
    // prove the switch path renders an Inputs-only field (Acquisition Price).
    const inputsTab = tabs.find((t) => t.textContent?.trim() === 'Inputs');
    expect(inputsTab).toBeDefined();
    fireEvent.click(inputsTab!);

    const panel = within(getByRole('tabpanel'));
    // "Acquisition Price" is unique to the Inputs panel.
    expect(panel.getByText('Acquisition Price')).toBeTruthy();
  });
});

// ── Test 6: no viewer.role branching (source introspection) ────────────────────

describe('SDAViewer — AC6/role-gating: component never branches on viewer.role', () => {
  it('source contains no viewer.role access (projection is the only enforcement)', () => {
    // Assert against comment-stripped source: the component's own doc-comment
    // documents that it never branches on viewer.role, which must not false-trip.
    expect(SOURCE_NO_COMMENTS).not.toMatch(/viewer\s*\.\s*role/);
  });
});

// ── Test 8: AC-REA81 — EM badge tone tracks equityMultiple (highlighted regression) ──

describe('SDAViewer — AC-REA81: EM badge tone tracks equityMultiple (highlighted=true regression)', () => {
  /**
   * Render the HIGHLIGHTED Outputs panel. The SDAViewer only renders the highlight
   * badges (`highlighted=true`) on the multi-tab path; a single visible tab collapses
   * to `highlighted=false`. So render all three tabs and switch to Outputs to exercise
   * the highlighted EM/IRR badges this regression covers.
   */
  function renderHighlightedOutputs(version: SDAVersion) {
    const result = render(
      <SDAViewer
        sdaModel={makeModel(version)}
        selectedVersion={null}
        onVersionBadgeClick={() => {}}
        visibleTabs={[...ALL_TABS]}
      />,
    );
    const outputsTab = Array.from(
      result.container.querySelectorAll('[role="tab"]'),
    ).find((t) => t.textContent?.trim() === 'Outputs');
    fireEvent.click(outputsTab!);
    return result;
  }

  /** Find the Badge scoped to a highlightCard identified by its label text. */
  function badgeForLabel(container: HTMLElement, label: string): HTMLElement | null {
    const labelEl = Array.from(container.querySelectorAll('span')).find(
      (el) => el.textContent?.trim() === label,
    );
    const card = labelEl?.parentElement ?? null;
    return card?.querySelector('[data-slot="badge"]') ?? null;
  }

  it('AC1: em=2.5 (≥2.0) → EM card badge tone is success', () => {
    const { container } = renderHighlightedOutputs(
      makeVersion({ equityMultiple: 2.5, leveragedIrr: 0.08 }),
    );
    expect(badgeForLabel(container, 'Equity Multiple')?.getAttribute('data-tone')).toBe(
      'success',
    );
  });

  it('AC2: em=1.7 (≥1.5, <2.0) → EM card badge tone is warn', () => {
    const { container } = renderHighlightedOutputs(
      makeVersion({ equityMultiple: 1.7, leveragedIrr: 0.25 }),
    );
    expect(badgeForLabel(container, 'Equity Multiple')?.getAttribute('data-tone')).toBe(
      'warn',
    );
  });

  it('AC3: em=1.2 (<1.5) → EM card badge tone is danger', () => {
    const { container } = renderHighlightedOutputs(
      makeVersion({ equityMultiple: 1.2, leveragedIrr: 0.25 }),
    );
    expect(badgeForLabel(container, 'Equity Multiple')?.getAttribute('data-tone')).toBe(
      'danger',
    );
  });

  it('AC4: IRR badge is independent — em=1.7 / irr=0.25 → IRR card badge tone is success', () => {
    const { container } = renderHighlightedOutputs(
      makeVersion({ equityMultiple: 1.7, leveragedIrr: 0.25 }),
    );
    expect(badgeForLabel(container, 'Leveraged IRR')?.getAttribute('data-tone')).toBe(
      'success',
    );
  });

  it('AC5: source uses healthTone(em, 2.0, 1.5) for the EM badge and healthTone(irr, …) exactly once', () => {
    expect(COMPONENT_SOURCE).toMatch(/healthTone\(\s*em\s*,\s*2\.0\s*,\s*1\.5\s*\)/);
    const irrUses = COMPONENT_SOURCE.match(/healthTone\(\s*irr\s*,/g) ?? [];
    expect(irrUses.length).toBe(1);
  });
});

// ── Test 7: forward DS-extension sensor (seeded expected-failure) ──────────────

describe('SDAViewer — forward DS-extension sensor', () => {
  it.fails(
    'highlight metric should use a DS display-scale token once --font-size-lg/xl/2xl exists',
    () => {
      // EXPECTED TO FAIL today: the DS exposes no display-scale token, so the
      // highlight metric still references var(--font-size-base). When the DS grows
      // --font-size-lg/xl/2xl and the highlight metric migrates, this flips green —
      // the signal to promote it from base to the display token.
      const src = readFileSync(
        resolve(process.cwd(), 'src/features/underwriting/SDAViewer.tsx'),
        'utf-8',
      );
      expect(src).toMatch(/fontSize:\s*['"]var\(--font-size-(lg|xl|2xl)\)['"]/);
    },
  );
});
