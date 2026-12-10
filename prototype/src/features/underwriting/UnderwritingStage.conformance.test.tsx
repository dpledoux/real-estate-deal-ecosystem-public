// @vitest-environment jsdom
/**
 * UnderwritingStage DS-conformance acceptance tests (REA-48).
 *
 * Proves the underwriting surfaces (UnderwritingStage / SDAViewer /
 * CapitalWaterfall / VersionHistory) conform to the `@rede/design-system`
 * source of visual truth, from the outside, the way the app renders them.
 *
 * jsdom does NOT run Tailwind, so these tests assert structural DS contracts —
 * `data-slot` / `data-tone` / `data-variant` attributes and DS token
 * `classList` membership (mirroring lib/ds-barrel-imports.test.tsx) — NOT
 * computed pixel values. A hand-rolled lookalike (a plain <div> styled to
 * resemble a Card) carries none of these, so it fails here.
 *
 * Static-source cases (4, 5, 6) read the component files directly to enforce
 * the no-hardcoded-literals / formatter-reuse / no-role-branch rules that
 * cannot be observed from a single render.
 */
import fs from 'node:fs';
import path from 'node:path';
import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PersonaProvider, PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { type Role } from '@/schemas/Role';
import { UnderwritingStage } from './UnderwritingStage';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

// Default PersonaProvider viewer is `sponsor` (full access) — exactly the
// surface we want to exercise for the rendering cases.
function renderAsSponsor() {
  return render(
    <ThemeProvider>
      <PersonaProvider>
        <UnderwritingStage />
      </PersonaProvider>
    </ThemeProvider>,
  );
}

// ── Static-source helpers ─────────────────────────────────────────────────────
const FILES = ['SDAViewer.tsx', 'CapitalWaterfall.tsx', 'VersionHistory.tsx', 'UnderwritingStage.tsx'];
const sources = FILES.map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8'));
const combined = sources.join('\n');
const readSource = (f: string) => fs.readFileSync(path.join(__dirname, f), 'utf8');

describe('UnderwritingStage — DS conformance (REA-48)', () => {
  // ── Case 1 — Card primitive in use (AC1) ──────────────────────────────────
  it('AC1: renders a real DS <Card> (data-slot=card + bg-card + rounded-xl) — gaming guard', () => {
    const { container } = renderAsSponsor();
    const card = container.querySelector('[data-slot="card"]') as HTMLElement | null;
    expect(card).not.toBeNull();
    // Discriminator classes emitted only by the genuine design-system Card —
    // a hand-rolled lookalike would carry neither.
    expect(card!.classList.contains('bg-card')).toBe(true);
    expect(card!.classList.contains('rounded-xl')).toBe(true);
  });

  // ── Case 2 — Badge tones for status/persona (AC1 + AC4) ───────────────────
  it('AC1+AC4: renders DS <Badge>s with semantic + persona tones', () => {
    const { container } = renderAsSponsor();
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    expect(badges.length).toBeGreaterThan(0);

    // AC4 — CapitalWaterfall sources/uses sanity footer carries a
    // success ("balanced") or warn ("delta") status badge.
    const statusTones = badges
      .map((b) => b.getAttribute('data-tone'))
      .filter((t): t is string => t !== null);
    expect(statusTones.some((t) => t === 'success' || t === 'warn')).toBe(true);

    // Persona chip uses a persona tone (sponsor by default viewer).
    const personaTones = new Set([
      'investor', 'broker', 'lender', 'attorney', 'title', 'sponsor',
    ]);
    expect(statusTones.some((t) => personaTones.has(t))).toBe(true);
  });

  // ── Case 3 — Button variants (AC1) ────────────────────────────────────────
  it('AC1: renders DS <Button> primitives (data-slot=button)', () => {
    const { container } = renderAsSponsor();
    const buttons = container.querySelectorAll('[data-slot="button"]');
    expect(buttons.length).toBeGreaterThan(0);
  });

  // ── Case 4 — No hardcoded literals in source (AC2) ────────────────────────
  it('AC2: no hardcoded hex colors in any underwriting component', () => {
    // Exclude HTML numeric character entities (&#9660; ▼, &#10003; ✓, …) — a
    // `#NNNN;` entity ref is glyph content, not a color literal. A real hex
    // color is a `#` NOT immediately preceded by `&` and NOT terminated by `;`.
    const hexMatches = (combined.match(/(?<!&)#[0-9a-fA-F]{3,8}\b(?!;)/g) ?? []);
    expect(hexMatches).toEqual([]);
  });

  it('AC2: no rgba() literals except the allow-listed R3 overlay scrim', () => {
    // Filter out the single allow-listed scrim line, tagged with `/* R3:` per spec
    // (no --color-overlay token exists yet in tokens.css).
    const offending = combined
      .split('\n')
      .filter((line) => line.includes('rgba(') && !line.includes('/* R3:'))
      // The scrim's value sits on the line *after* its `/* R3: ... */` comment,
      // so also drop a `background: 'rgba(0, 0, 0, 0.65)'` overlay literal.
      .filter((line) => !/background:\s*'rgba\(0, 0, 0, 0\.65\)'/.test(line));
    expect(offending).toEqual([]);
  });

  it('AC2: no raw px font-size literals except the allow-listed display sizes', () => {
    // AC2 targets color/size/radius/SPACING literals. tokens.css has no display
    // type scale above --font-size-base (13px), so three display-scale font
    // sizes are unavoidably raw and allow-listed:
    //   allow-listed: --font-size-lg/xl/2xl tokens not yet in tokens.css
    //   (FEEDBACK from frontend-builder). 28px (SDA highlight metric) is no
    //   longer emitted (REA-53 tokenized it to --font-size-base);
    //   40px = no-access icon, 18px = no-access title.
    // This case polices ONLY `fontSize: 'NNpx'` declarations — border-width
    // shorthands (`1px solid …`) and the small structural geometry primitives
    // (dots/connectors/min-widths) below have NO corresponding DS token and are
    // out of AC2's color/spacing/radius scope. The spacing-mapped offenders are
    // policed separately in the next case.
    const ALLOWED = new Set(['40px', '18px']);
    const fontSizePx = combined.match(/fontSize:\s*['"]?\d+px['"]?/g) ?? [];
    const offending = fontSizePx.filter((m) => {
      const px = m.match(/\d+px/)?.[0] ?? '';
      return !ALLOWED.has(px);
    });
    expect(offending).toEqual([]);
  });

  it('AC2: no raw px on a SPACING property that maps to an existing --space-* token', () => {
    // AC2's "spacing literals" = padding / margin / gap (the box-model spacing
    // axis the DS --space-* scale exists for). A raw px on one of these — when a
    // token of that exact size exists — is a genuine violation that MUST be
    // tokenized. Dimensional props (width/height/top/left/min*/max*) and
    // border-widths are NOT spacing and have NO DS token scale, so they are
    // legitimately raw (untokenizable structural geometry).
    const SPACING_PROPS = /(padding|margin|gap|rowGap|columnGap|inset)\b/i;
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

  // ── Case 5 — Formatter reuse from @/lib/format (AC5) ──────────────────────
  it('AC5: CapitalWaterfall + SDAViewer reuse @/lib/format helpers', () => {
    const cw = readSource('CapitalWaterfall.tsx');
    const sda = readSource('SDAViewer.tsx');

    expect(cw).toMatch(/from ['"]@\/lib\/format['"]/);
    expect(sda).toMatch(/from ['"]@\/lib\/format['"]/);

    // Must NOT reimplement currency/percent formatting locally.
    for (const src of [cw, sda]) {
      expect(src).not.toMatch(/new Intl\.NumberFormat/);
      expect(src).not.toMatch(/function formatCurrency/);
      expect(src).not.toMatch(/function formatPct/);
    }
  });

  // ── Case 6 — No viewer.role rendering branch (AC7) ────────────────────────
  it('AC7: no viewer.role used as an element-hiding / return-null gate', () => {
    const roleLines = combined
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('viewer.role'));

    // Label/display lookups (e.g. resolvePersonaTone(viewer.role)) are fine.
    // A role-gate that hides UI is not — flag any conditional/return on the role.
    const gateLike = roleLines.filter(
      (l) =>
        /^if\s*\(.*viewer\.role/.test(l) ||
        /viewer\.role[^]*\?[^]*null/.test(l) ||
        /return\s+null/.test(l) ||
        /&&\s*viewer\.role/.test(l),
    );
    expect(gateLike).toEqual([]);
  });

  // ── Case 7 — data-ds-root wrapper present (AC7 + R1 resolved) ──────────────
  it('AC7: stage root carries data-ds-root wrapper', () => {
    // R1 regression guard: DS Badge tones require --ds-* vars from a
    // data-ds-root ancestor. R1 was RESOLVED by frontend-builder; if someone
    // removes the wrapper, the persona/semantic tones silently break and this
    // sensor catches it.
    const { container } = renderAsSponsor();
    expect(container.querySelector('[data-ds-root]')).not.toBeNull();
  });
});

// ── REA-85 — persona chip toned directly by viewer.role (lp first-class tone) ──

function renderAsRole(role: Role) {
  const ctx: PersonaContextType = {
    viewer: { role, partyId: '550e8400-e29b-41d4-a716-446655440001' },
    setRole: () => {},
    setLpPartyId: () => {},
  };
  return render(
    <ThemeProvider>
      <PersonaContext.Provider value={ctx}>
        <UnderwritingStage />
      </PersonaContext.Provider>
    </ThemeProvider>,
  );
}

describe('UnderwritingStage — persona chip DS-toned by viewer.role (REA-85)', () => {
  // The lp→investor Badge-tone resolver workaround is gone: the Badge now
  // receives viewer.role directly, so data-tone === the viewer's persona. (lp
  // itself has no Underwriting access — it renders the no-access Card with no
  // chip — so the direct-mapping proof uses the full-access personas.)
  it.each(['sponsor', 'lender', 'broker'] as const)(
    '%s chip carries data-tone matching the viewer role',
    (role) => {
      const { container } = renderAsRole(role);
      const chip = container.querySelector('[data-slot="badge"][data-tone]') as HTMLElement | null;
      // The persona "Viewing as" chip is the badge in the stage header.
      const personaChip = Array.from(
        container.querySelectorAll('[data-slot="badge"]'),
      ).find((b) => b.getAttribute('data-tone') === role) as HTMLElement | undefined;
      expect(chip).not.toBeNull();
      expect(personaChip, `expected a header Badge with data-tone="${role}"`).toBeDefined();
    },
  );

  it('lp sees the no-access Card (no persona chip rendered)', () => {
    const { container, getByText } = renderAsRole('lp');
    expect(getByText('Underwriting Not Available')).toBeTruthy();
    // No header persona Badge in the no-access branch.
    expect(container.querySelector('[data-slot="badge"]')).toBeNull();
  });

  it('has no lp→investor Badge-tone resolver workaround in UnderwritingStage source', () => {
    const code = readSource('UnderwritingStage.tsx')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
    expect(code).not.toMatch(/resolvePersonaId|resolvePersonaTone/);
    expect(code).not.toMatch(/\bBadgeTone\b/);
    expect(code).not.toMatch(/lp[^]*?investor|investor[^]*?lp/);
  });
});
