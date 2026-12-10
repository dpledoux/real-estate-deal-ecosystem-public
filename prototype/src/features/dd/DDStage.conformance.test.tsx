// @vitest-environment jsdom
/**
 * DDStage DS-conformance acceptance tests (REA-51).
 *
 * Proves the Due-Diligence surfaces (DDStage / DocumentVault / DocumentPreview /
 * BlockingItems) conform to the `@rede/design-system` source of visual truth,
 * from the outside, the way the app renders them.
 *
 * jsdom does NOT run Tailwind, so the render cases assert structural DS
 * contracts — `data-slot` / `data-tone` / `data-variant` attributes and DS
 * token `classList` membership (mirroring UnderwritingStage.conformance) — NOT
 * computed pixel values. A hand-rolled lookalike (a plain <div> styled to
 * resemble a Card) carries none of these, so it fails here.
 *
 * Static-source cases read the component files directly to enforce the
 * no-hardcoded-literals / no-role-branch rules that cannot be observed from a
 * single render.
 */
import fs from 'node:fs';
import path from 'node:path';
import { useEffect, useRef } from 'react';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PersonaProvider, usePersona } from '@/context/PersonaContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { type Role } from '@/schemas/Role';
import { BlockingItems } from './BlockingItems';
import { DDStage } from './DDStage';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

// Default PersonaProvider viewer is `sponsor` (full access) — the surface that
// exercises documents, the preview pane, and the blocking-items list.
function renderAsSponsor() {
  return render(
    <ThemeProvider>
      <PersonaProvider>
        <DDStage />
      </PersonaProvider>
    </ThemeProvider>,
  );
}

// Drives PersonaContext to a non-default role on mount via the SAME public hook
// the PersonaSwitcher UI uses (DDStage has no viewer prop — the projection reads
// the context). Mirrors DealPage.acceptance.test.tsx's PersonaSetter: a ref guard
// + mount-once effect avoids the setRole→render→setState loop that OOM-kills the
// worker. This is how a real user "views as" lender / LP.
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

function renderAsRole(role: Role) {
  let result!: ReturnType<typeof render>;
  act(() => {
    result = render(
      <ThemeProvider>
        <PersonaProvider>
          <PersonaSetter role={role} />
          <DDStage />
        </PersonaProvider>
      </ThemeProvider>,
    );
  });
  return result;
}

// ── Static-source helpers ─────────────────────────────────────────────────────
const FILES = [
  'DDStage.tsx',
  'DocumentVault.tsx',
  'DocumentPreview.tsx',
  'BlockingItems.tsx',
];
const sources = FILES.map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8'));
const combined = sources.join('\n');

describe('DDStage — DS conformance (REA-51)', () => {
  // ── Case 1 — Card primitive in use ────────────────────────────────────────
  it('renders real DS <Card>s (data-slot=card + bg-card + rounded-xl) — gaming guard', () => {
    const { container } = renderAsSponsor();
    const cards = Array.from(
      container.querySelectorAll('[data-slot="card"]'),
    ) as HTMLElement[];
    // Vault + BlockingItems are always DS Cards; the Preview pane is a Card too
    // once a document is selected (default render shows its empty state).
    expect(cards.length).toBeGreaterThanOrEqual(2);
    // Discriminator classes emitted only by the genuine design-system Card —
    // a hand-rolled lookalike would carry neither.
    for (const card of cards) {
      expect(card.classList.contains('bg-card')).toBe(true);
      expect(card.classList.contains('rounded-xl')).toBe(true);
    }
  });

  // ── Case 2 — Badge tones for persona + status ─────────────────────────────
  it('renders DS <Badge>s with a persona tone + a semantic status tone', () => {
    const { container } = renderAsSponsor();
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    expect(badges.length).toBeGreaterThan(0);

    const tones = badges
      .map((b) => b.getAttribute('data-tone'))
      .filter((t): t is string => t !== null);

    // Persona chip uses a persona tone (sponsor by default viewer).
    const personaTones = new Set([
      'investor', 'broker', 'lender', 'attorney', 'title', 'sponsor',
    ]);
    expect(tones.some((t) => personaTones.has(t))).toBe(true);

    // The blocking-items header + task chips carry semantic tones
    // (success / warn / danger) depending on completion state.
    const semanticTones = new Set(['success', 'warn', 'danger', 'info']);
    expect(tones.some((t) => semanticTones.has(t))).toBe(true);
  });

  // ── Case 2b — Preview pane becomes a DS Card on document selection ────────
  it('renders the DocumentPreview as a DS <Card> once a document is selected', () => {
    const { container } = renderAsSponsor();
    const beforeCards = container.querySelectorAll('[data-slot="card"]').length;

    // Click the first vault doc-row (a DS Button) to select a document.
    const docRow = container.querySelector(
      '[data-slot="button"][aria-label^="Select document"]',
    ) as HTMLElement | null;
    expect(docRow).not.toBeNull();
    fireEvent.click(docRow!);

    const afterCards = container.querySelectorAll('[data-slot="card"]').length;
    // The preview pane mounts a third genuine DS Card.
    expect(afterCards).toBeGreaterThan(beforeCards);
  });

  // ── Case 3 — Button primitives ────────────────────────────────────────────
  it('renders DS <Button> primitives (data-slot=button)', () => {
    const { container } = renderAsSponsor();
    const buttons = container.querySelectorAll('[data-slot="button"]');
    // Footer nav (2) + every doc-row in the vault.
    expect(buttons.length).toBeGreaterThan(2);
  });

  // ── Case 4 — No hardcoded literals in source ──────────────────────────────
  it('has no hardcoded hex colors in any DD component', () => {
    // Exclude HTML numeric character entities — a `#NNNN;` entity ref is glyph
    // content, not a color literal. A real hex color is a `#` NOT immediately
    // preceded by `&` and NOT terminated by `;`.
    const hexMatches = combined.match(/(?<!&)#[0-9a-fA-F]{3,8}\b(?!;)/g) ?? [];
    expect(hexMatches).toEqual([]);
  });

  it('has no rgba() literals', () => {
    const offending = combined
      .split('\n')
      .filter((line) => line.includes('rgba('));
    expect(offending).toEqual([]);
  });

  it('has no raw px font-size literals except the allow-listed display glyphs', () => {
    // tokens.css has no display type scale above --font-size-base (13px), so the
    // display-scale glyph sizes (file/status emoji + empty-state icons) are
    // unavoidably raw and allow-listed (FEEDBACK: design-system needs a display
    // type scale --font-size-lg/xl/2xl):
    //   14px = vault file glyph · 16px = blocking-item status glyph
    //   40px = empty-state icon  · 48px = pdf-placeholder icon
    const ALLOWED = new Set(['14px', '16px', '40px', '48px']);
    const fontSizePx = combined.match(/fontSize:\s*['"]?\d+px['"]?/g) ?? [];
    const offending = fontSizePx.filter((m) => {
      const px = m.match(/\d+px/)?.[0] ?? '';
      return !ALLOWED.has(px);
    });
    expect(offending).toEqual([]);
  });

  it('has no raw px on a SPACING property that maps to an existing --space-* token', () => {
    // AC: a raw px on padding/margin/gap — when a token of that exact size
    // exists — is a genuine violation that MUST be tokenized. Dimensional props
    // (width/height/top/left/min*/max*) and border-widths are NOT spacing and
    // have NO DS token scale, so they are legitimately raw.
    // Match spacing props INCLUDING camelCase longhands. A `\b` word boundary
    // after `margin`/`padding` is blind to `marginBottom`/`paddingTop` (the n→B
    // transition is not a word boundary), so a stray camelCase spacing literal
    // would slip through. Anchor on the prefix instead: any property whose name
    // starts with padding/margin, plus the gap/inset family.
    const SPACING_PROPS =
      /(padding|margin)([A-Z]\w*)?|(row|column)?gap|inset(block|inline)?(start|end)?/i;
    const TOKENIZABLE_PX = new Set([
      '4px', '8px', '12px', '16px', '20px', '24px', '28px',
      '32px', '40px', '48px', '56px', '64px', '96px',
    ]);
    const offending: string[] = [];
    combined.split('\n').forEach((line) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      if (!SPACING_PROPS.test(t)) return;
      const pxes = t.match(/\d+px/g) ?? [];
      pxes.forEach((px) => {
        if (TOKENIZABLE_PX.has(px)) offending.push(`${t} → ${px}`);
      });
    });
    expect(offending).toEqual([]);
  });

  // ── Case 5 — No viewer.role rendering branch ──────────────────────────────
  it('uses no viewer.role as an element-hiding / return-null gate', () => {
    const roleLines = combined
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('viewer.role'));

    // Label/tone lookups (resolvePersonaLabel/Tone(viewer.role)) are fine.
    // A role-gate that hides UI is not.
    const gateLike = roleLines.filter(
      (l) =>
        /^if\s*\(.*viewer\.role/.test(l) ||
        /viewer\.role[^]*\?[^]*null/.test(l) ||
        /&&\s*viewer\.role/.test(l),
    );
    expect(gateLike).toEqual([]);
  });

  // ── REA-85 — no lp→investor Badge-tone resolver workaround ────────────────
  it('REA-85: DDStage has no lp→investor Badge-tone resolver workaround', () => {
    const ddSrc = sources[FILES.indexOf('DDStage.tsx')]!
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
    expect(ddSrc).not.toMatch(/resolvePersonaId|resolvePersonaTone/);
    expect(ddSrc).not.toMatch(/\bBadgeTone\b/);
    expect(ddSrc).not.toMatch(/lp[^]*?investor|investor[^]*?lp/);
  });

  // ── Case 6 — data-ds-root wrapper present (R1 regression guard) ───────────
  it('carries a data-ds-root wrapper so DS --ds-* tones resolve', () => {
    // DS Badge tones require --ds-* vars from a data-ds-root ancestor. If the
    // wrapper is removed, persona/semantic tones silently break — this sensor
    // catches it.
    const { container } = renderAsSponsor();
    expect(container.querySelector('[data-ds-root]')).not.toBeNull();
  });

  // ── REA-55 T1 — no raw numeric font-weight literals ───────────────────────
  it('has no raw numeric font-weight literals (weights are tokenized)', () => {
    // A raw fontWeight: 400 / "500" / 600 is a hardcoded design literal — the DS
    // exposes --font-weight-normal/medium/semibold/bold for exactly these. The
    // REA-55 change tokenized the last 4 raw fontWeight literals in DocumentVault
    // and DocumentPreview; this sensor keeps them from creeping back.
    const rawWeights = combined.match(/fontWeight:\s*['"]?\d{3}['"]?/g) ?? [];
    expect(rawWeights).toEqual([]);
  });

  // ── REA-55 T2 — doc-row title weights resolve to DS tokens ────────────────
  it('REA-55 T2: vault doc title uses the regular-weight token; selected uses medium', () => {
    // Render the real DDStage as sponsor (full vault) — jsdom applies inline
    // `style` (CSSOM), so the literal `var(--font-weight-*)` string is observable
    // on `element.style.fontWeight`, even though Tailwind classes are not resolved.
    const { container } = renderAsSponsor();

    const docRows = Array.from(
      container.querySelectorAll<HTMLElement>(
        '[data-slot="button"][aria-label^="Select document"]',
      ),
    );
    expect(docRows.length).toBeGreaterThan(0);

    // The doc-row title is the FIRST <span> inside the row's <div> meta column;
    // it carries the fontWeight token (regular when unselected). Locate it by the
    // doc-title text (the aria-label is "Select document: <title>").
    const firstRow = docRows[0]!;
    const titleText = (firstRow.getAttribute('aria-label') ?? '').replace(
      /^Select document:\s*/,
      '',
    );
    const unselectedTitle = Array.from(
      firstRow.querySelectorAll<HTMLElement>('span'),
    ).find((s) => s.textContent === titleText);
    expect(
      unselectedTitle,
      'expected to find the doc-title span in the unselected row',
    ).toBeDefined();
    expect(unselectedTitle!.style.fontWeight).toBe('var(--font-weight-normal)');

    // Select the row → the title flips to the medium-weight token.
    fireEvent.click(firstRow);
    const selectedRow = container.querySelector<HTMLElement>(
      `[data-slot="button"][aria-label="Select document: ${titleText}"]`,
    );
    expect(selectedRow, 'expected the selected doc-row to still be present').not.toBeNull();
    const selectedTitle = Array.from(
      selectedRow!.querySelectorAll<HTMLElement>('span'),
    ).find((s) => s.textContent === titleText);
    expect(selectedTitle, 'expected the doc-title span in the selected row').toBeDefined();
    expect(selectedTitle!.style.fontWeight).toBe('var(--font-weight-medium)');
  });

  // ── REA-55 T3 — preview empty-state + PDF-placeholder titles use medium ───
  it('REA-55 T3: preview empty-state and PDF-placeholder titles use the medium-weight token', () => {
    // Default DDStage render: no doc selected → DocumentPreview shows its empty
    // state with the "Select a document to preview" title.
    const { container } = renderAsSponsor();
    const emptyTitle = Array.from(
      container.querySelectorAll<HTMLElement>('p'),
    ).find((p) => p.textContent === 'Select a document to preview');
    expect(emptyTitle, 'expected the empty-state title <p>').toBeDefined();
    expect(emptyTitle!.style.fontWeight).toBe('var(--font-weight-medium)');

    // Select the first doc → the preview mounts its PDF placeholder, whose title
    // <p> (role="img" container's inner title) also carries the medium token.
    const firstRow = container.querySelector<HTMLElement>(
      '[data-slot="button"][aria-label^="Select document"]',
    );
    expect(firstRow).not.toBeNull();
    const docTitleText = (firstRow!.getAttribute('aria-label') ?? '').replace(
      /^Select document:\s*/,
      '',
    );
    fireEvent.click(firstRow!);

    const placeholder = container.querySelector<HTMLElement>(
      `[role="img"][aria-label="Preview of ${docTitleText}"]`,
    );
    expect(placeholder, 'expected the PDF placeholder region').not.toBeNull();
    const placeholderTitle = Array.from(
      placeholder!.querySelectorAll<HTMLElement>('p'),
    ).find((p) => p.textContent === docTitleText);
    expect(placeholderTitle, 'expected the PDF-placeholder title <p>').toBeDefined();
    expect(placeholderTitle!.style.fontWeight).toBe('var(--font-weight-medium)');
  });

  // ── REA-55 T4 — tokens.css defines the two weight tokens ───────────────────
  it('REA-55 T4: tokens.css defines --font-weight-normal and --font-weight-medium', () => {
    const css = fs.readFileSync(
      path.join(__dirname, '../../styles/tokens.css'),
      'utf8',
    );
    expect(css).toMatch(/--font-weight-normal:\s*400/);
    expect(css).toMatch(/--font-weight-medium:\s*500/);
  });

  // ── AC5 — every DS primitive import comes from @rede/design-system ─────────
  it('AC5: imports Card / Badge / Button only from @rede/design-system', () => {
    // The DS package is the single source of visual truth. Each component file
    // that uses a DS primitive must import it from @rede/design-system and from
    // NO off-system / shadow path (a re-introduced @/components/ui/* lookalike
    // would slip past the render guards if it kept the data-slot attrs).
    const DS_USERS = FILES.map((f) => ({
      file: f,
      text: fs.readFileSync(path.join(__dirname, f), 'utf8'),
    }));

    const PRIMITIVE = /\b(Card|CardHeader|CardContent|Badge|Button)\b/;
    for (const { file, text } of DS_USERS) {
      // Collect every import statement that pulls a DS primitive identifier.
      const importLines = text
        .split('\n')
        .filter((l) => /^\s*import\b/.test(l) && PRIMITIVE.test(l));
      for (const line of importLines) {
        // Any line importing a DS primitive MUST resolve to @rede/design-system.
        expect(
          /from\s+['"]@rede\/design-system['"]/.test(line),
          `${file}: DS primitive imported from a non-DS path → ${line.trim()}`,
        ).toBe(true);
      }
      // And NO off-system shadow primitive path may be imported at all.
      expect(
        /from\s+['"]@\/components\/ui\/(card|badge|button)['"]/.test(text),
        `${file}: imports a retired @/components/ui shadow primitive`,
      ).toBe(false);
    }
  });
});

// ── AC4 — behavior + persona-visibility preserved (the user-facing contract) ──
//
// These drive DDStage through the real PersonaContext at lender / LP / sponsor
// and assert what the persona actually sees — the projection is the only
// enforcement surface, so this proves the role-gating survives the DS migration.
describe('DDStage — AC4 behavior + persona visibility (REA-51)', () => {
  it('AC4: lender viewer sees a filtered, NON-empty document vault', () => {
    const { container } = renderAsRole('lender');

    const vault = container.querySelector(
      '[data-slot="card"][aria-label="Documents"]',
    ) as HTMLElement | null;
    expect(vault).not.toBeNull();

    // Lender-visible docs (Phase I/II ESA, survey, …) render as selectable rows.
    const docRows = vault!.querySelectorAll(
      '[data-slot="button"][aria-label^="Select document"]',
    );
    expect(docRows.length).toBeGreaterThan(0);

    // It must NOT be the empty-state copy.
    expect(vault!.textContent).not.toContain(
      'No documents available for your role',
    );

    // The vault count Badge (the secondary chip in the header) reflects a
    // non-zero filtered set — and FEWER than the sponsor's full 13-doc vault,
    // proving the projection actually filtered rather than passing everything
    // through. (Asserted on the count chip specifically, not the whole
    // textContent, so file-size strings like "500 KB" can't confound it.)
    const countBadge = vault!.querySelector(
      '[data-slot="badge"]',
    ) as HTMLElement | null;
    expect(countBadge).not.toBeNull();
    const count = Number(countBadge!.textContent);
    expect(Number.isNaN(count)).toBe(false);
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(13);
  });

  it('REA-85: LP viewer chip is toned via the first-class DS `lp` token (data-tone="lp")', () => {
    // The lp→investor Badge-tone resolver is gone — the Badge now receives
    // viewer.role directly, so the lp header chip carries data-tone="lp".
    const { container } = renderAsRole('lp');
    const chip = container.querySelector('[data-slot="badge"][data-tone="lp"]') as HTMLElement;
    expect(chip).not.toBeNull();
    expect(chip.textContent).toBe('LP Investor');
  });

  it('AC4: LP viewer triggers the empty-state in BOTH the vault and blocking items', () => {
    const { container } = renderAsRole('lp');

    const vault = container.querySelector(
      '[data-slot="card"][aria-label="Documents"]',
    ) as HTMLElement | null;
    expect(vault).not.toBeNull();
    expect(vault!.textContent).toContain('No documents available for your role');
    // Zero selectable doc rows for the LP in DD.
    expect(
      vault!.querySelectorAll('[data-slot="button"][aria-label^="Select document"]')
        .length,
    ).toBe(0);

    const blocking = container.querySelector(
      '[data-slot="card"][aria-label="Blocking Items"]',
    ) as HTMLElement | null;
    expect(blocking).not.toBeNull();
    expect(blocking!.textContent).toContain(
      'No blocking items visible for your role',
    );
  });

  it('AC4: a hasRisk document renders a <Badge tone="danger"> in the preview', () => {
    // Sponsor sees the risk docs (Roof / HVAC inspection, Phase I/II ESA, survey).
    const { container } = renderAsSponsor();

    // Select the Phase I ESA risk doc by its aria-label (hasRisk:true in fixture).
    const riskRow = Array.from(
      container.querySelectorAll<HTMLElement>(
        '[data-slot="button"][aria-label^="Select document"]',
      ),
    ).find((b) => /Phase I Environmental/i.test(b.getAttribute('aria-label') ?? ''));
    expect(riskRow, 'expected a Phase I ESA risk doc row in the sponsor vault').toBeDefined();

    fireEvent.click(riskRow!);

    // The preview's risk flag is a genuine DS Badge carrying the danger tone.
    const dangerBadge = container.querySelector(
      '[data-slot="badge"][data-tone="danger"][aria-label="Document has a flagged risk"]',
    );
    expect(dangerBadge).not.toBeNull();
    expect(dangerBadge!.textContent).toContain('Possible Issue');
  });

  it('AC4: Next-Stage button is DISABLED while any blocking task is incomplete', () => {
    // The live fixture's DD tasks are all todo/in-progress/blocked, so the
    // sponsor (full visibility) can never proceed — the gate must hold.
    const { container } = renderAsSponsor();
    const nextBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-slot="button"]'),
    ).find((b) => /Next Stage/i.test(b.textContent ?? ''));
    expect(nextBtn, 'expected a Next Stage button').toBeDefined();
    expect(nextBtn!.disabled).toBe(true);
    expect(nextBtn!.getAttribute('aria-disabled')).toBe('true');
  });

  it('AC4: the all-complete state flips BlockingItems to its ready-to-proceed footer', () => {
    // No live persona reaches an all-done DD task set, so the "enabled when all
    // done/skipped" half of AC4 is proven on the prop-driven BlockingItems
    // primitive (DDStage derives `allComplete` from the same isComplete rule and
    // toggles the button's `disabled={!allComplete}` off the same boolean).
    const allDoneTasks = [
      makeTask('t-1', 'done'),
      makeTask('t-2', 'skipped'),
    ];
    const { container } = render(
      <ThemeProvider>
        <PersonaProvider>
          <div data-ds-root>
            <BlockingItems tasks={allDoneTasks} parties={[]} />
          </div>
        </PersonaProvider>
      </ThemeProvider>,
    );

    const panel = container.querySelector(
      '[data-slot="card"][aria-label="Blocking Items"]',
    ) as HTMLElement;
    expect(panel.textContent).toContain('All items complete');
    // Header chip flips to the success tone ("All clear").
    const headerBadge = panel.querySelector('[data-slot="badge"][data-tone="success"]');
    expect(headerBadge).not.toBeNull();
    expect(headerBadge!.textContent).toContain('All clear');
  });

  it('AC4: an incomplete task set keeps BlockingItems in its blocking footer', () => {
    const mixed = [makeTask('t-1', 'done'), makeTask('t-2', 'todo')];
    const { container } = render(
      <ThemeProvider>
        <PersonaProvider>
          <div data-ds-root>
            <BlockingItems tasks={mixed} parties={[]} />
          </div>
        </PersonaProvider>
      </ThemeProvider>,
    );
    const panel = container.querySelector(
      '[data-slot="card"][aria-label="Blocking Items"]',
    ) as HTMLElement;
    expect(panel.textContent).toMatch(/blocking stage progression/);
    // A todo task carries a danger header chip ("1 open").
    expect(
      panel.querySelector('[data-slot="badge"][data-tone="danger"]'),
    ).not.toBeNull();
  });
});

// ── Expected-failure seed (model-upgrade sensor) ──────────────────────────────
//
// AC2's font-size case allow-lists raw display-scale glyph sizes (14/16/40/48px)
// ONLY because tokens.css has no display type scale above --font-size-base. The
// CORRECT end-state is a DS display token (--font-size-lg/xl/2xl) so these glyphs
// stop being raw literals. This `.fails` asserts that desired end-state; it is
// RED on main today (no such token) and is the signal that the DS gap is closed
// when it ever passes. An unexpected PASS = the DS grew the scale → un-skip the
// allow-list and tokenize. Recorded as expected_failure in the evidence file.
describe('DDStage — expected failure (DS display-scale gap, REA-51)', () => {
  it.fails(
    'EXPECTED-FAIL: DD glyph sizes are tokenized (no raw display-scale px once DS ships --font-size-lg/xl/2xl)',
    () => {
      const ddSources = FILES.map((f) =>
        fs.readFileSync(path.join(__dirname, f), 'utf8'),
      ).join('\n');
      // Today the display glyphs are unavoidably raw (14/16/40/48px). When the DS
      // ships a display type scale this becomes tokenizable and the assertion below
      // (zero raw fontSize px anywhere) should start holding.
      const rawFontPx = ddSources.match(/fontSize:\s*['"]?\d+px['"]?/g) ?? [];
      expect(rawFontPx).toEqual([]);
    },
  );
});

// ── Local test-data builder ───────────────────────────────────────────────────
function makeTask(id: string, status: 'todo' | 'in-progress' | 'blocked' | 'done' | 'skipped') {
  return {
    id,
    dealId: 'bridgewater-flats',
    stage: 'dd' as const,
    title: `Task ${id}`,
    status,
    visibility: ['sponsor'] as const,
  } as unknown as import('@/schemas/Task').Task;
}
