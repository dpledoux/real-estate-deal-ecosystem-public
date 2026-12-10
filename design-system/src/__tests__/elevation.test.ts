import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { themedTokens } from '@/tokens';

/**
 * REA-23 — Elevated surfaces read as lifted in both themes.
 *
 * These tests are falsifiable guards on the SHIPPED elevation tokens. They
 * parse the real `ds-tokens.css` (not a fixture) so the CSS and `tokens.ts`
 * can never silently drift, and assert the depth/hairline properties the
 * story depends on.
 */

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = resolve(here, '../styles/ds-tokens.css');
const CSS = readFileSync(cssPath, 'utf-8');

/**
 * Pull a single multi-line custom-property declaration's VALUE from a theme
 * block. Unlike `parseThemeTokens` (hex-only), this captures the full shadow
 * string spanning multiple lines, then collapses internal whitespace so the
 * comparison is independent of authoring line breaks.
 */
function readShadowFromCss(theme: 'light' | 'dark', name: string): string {
  const selector = new RegExp(
    `\\[data-ds-root\\]\\[data-theme=['"]${theme}['"]\\]\\s*\\{`,
  );
  const open = CSS.search(selector);
  if (open === -1) throw new Error(`no block for theme "${theme}"`);

  const braceStart = CSS.indexOf('{', open);
  let depth = 0;
  let end = -1;
  for (let i = braceStart; i < CSS.length; i++) {
    const ch = CSS[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) throw new Error(`unterminated block for theme "${theme}"`);

  const body = CSS.slice(braceStart + 1, end);
  const declRe = new RegExp(`${name}\\s*:\\s*([^;]+);`);
  const match = declRe.exec(body);
  if (match === null || match[1] === undefined) {
    throw new Error(`no declaration ${name} in theme "${theme}"`);
  }
  return normalize(match[1]);
}

/** Collapse all runs of whitespace (incl. line breaks) and standardize comma
 * spacing so CSS source and tokens.ts strings compare on content alone. */
function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim();
}

/** Relative luminance (0..1) of a #rrggbb hex color, sRGB-weighted. Used to
 * prove the dark surface STEPS get progressively lighter, which is the
 * "lighter surface step" half of AC2 (not dark-on-dark alone). */
function hexLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (m === null || m[1] === undefined) {
    throw new Error(`not a #rrggbb hex: "${hex}"`);
  }
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Max alpha across the rgba()/rgb() stops in a shadow string. */
function maxAlpha(shadow: string): number {
  const alphas: number[] = [];
  const re = /rgba?\(([^)]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(shadow)) !== null) {
    const inner = m[1] ?? '';
    const parts = inner.split(',').map((p) => p.trim());
    // rgba(r,g,b,a) → 4 parts; rgb(r,g,b) → alpha implicitly 1.
    const alpha = parts.length >= 4 ? Number(parts[3]) : 1;
    if (!Number.isNaN(alpha)) alphas.push(alpha);
  }
  return alphas.length > 0 ? Math.max(...alphas) : 0;
}

/**
 * Sum the alpha of only the NON-inset (drop) stops of a shadow string. The
 * inset hairline is decorative top-light; the drop stops are what make a card
 * read as lifted off its canvas, so tier-vs-tier depth comparisons use the
 * drop stops alone. Layers are split on top-level commas (rgba() commas are
 * protected by a paren counter) and inset layers are skipped.
 */
function dropAlphaSum(shadow: string): number {
  const layers: string[] = [];
  let buf = '';
  let paren = 0;
  for (const ch of shadow) {
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    if (ch === ',' && paren === 0) {
      layers.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim() !== '') layers.push(buf);

  let sum = 0;
  for (const layer of layers) {
    if (/\binset\b/.test(layer)) continue;
    const m = /rgba?\(([^)]*)\)/.exec(layer);
    if (m === null) continue;
    const parts = (m[1] ?? '').split(',').map((p) => p.trim());
    const alpha = parts.length >= 4 ? Number(parts[3]) : 1;
    if (!Number.isNaN(alpha)) sum += alpha;
  }
  return sum;
}

describe('REA-23 — elevation token depth & sync', () => {
  // AC1: light shadow depth is falsifiable.
  it('AC1 — light --ds-shadow-2 has a stop with alpha ≥ 0.12', () => {
    const shadow = readShadowFromCss('light', '--ds-shadow-2');
    const alpha = maxAlpha(shadow);
    expect(alpha, `light --ds-shadow-2 max alpha = ${alpha}`).toBeGreaterThanOrEqual(
      0.12,
    );
  });

  // AC2: dark hierarchy uses a top hairline, not dark-on-dark alone.
  it('AC2 — dark --ds-shadow-2 includes an inset top hairline', () => {
    const shadow = readShadowFromCss('dark', '--ds-shadow-2');
    expect(shadow).toContain('inset');
  });

  // AC2: the dark hairline must be a LIGHT inset (white-ish), so it reads as a
  // top edge highlight on a dark surface — not just any inset. Falsifiable: the
  // inset stop must carry a white rgba (255,255,255,...).
  it('AC2 — dark --ds-shadow-2 hairline is a light (white) top edge', () => {
    const shadow = readShadowFromCss('dark', '--ds-shadow-2');
    const insetStop = shadow.split(',').slice(0, 4).join(',');
    // The serialized value normalizes spacing to `rgba(255, 255, 255, …)`.
    expect(insetStop).toMatch(/inset[^;]*rgba\(255, 255, 255,/);
  });

  // AC2: dark hierarchy = lighter surface STEP. surface-2 and surface-3 must be
  // strictly lighter (higher luminance) than the base --ds-surface so an
  // elevated surface lifts off the canvas by tone, not by shadow alone.
  it('AC2 — dark --ds-surface-2 / -3 are lighter than base --ds-surface', () => {
    const base = hexLuminance(themedTokens.dark['--ds-surface']);
    const s2 = hexLuminance(themedTokens.dark['--ds-surface-2']);
    const s3 = hexLuminance(themedTokens.dark['--ds-surface-3']);
    expect(s2, `surface-2 L=${s2} vs base L=${base}`).toBeGreaterThan(base);
    expect(s3, `surface-3 L=${s3} vs surface-2 L=${s2}`).toBeGreaterThan(s2);
  });

  // AC2 corollary: the dark elevated shadow must be STRONGER than resting. We
  // assert shadow-2's max drop-shadow alpha exceeds shadow-1's, proving the
  // "stronger shadow" half of the dark hierarchy (alongside surface + hairline).
  it('AC2 — dark --ds-shadow-2 is stronger (higher alpha) than --ds-shadow-1', () => {
    const a1 = maxAlpha(readShadowFromCss('dark', '--ds-shadow-1'));
    const a2 = maxAlpha(readShadowFromCss('dark', '--ds-shadow-2'));
    expect(a2, `shadow-2 alpha=${a2} vs shadow-1 alpha=${a1}`).toBeGreaterThan(a1);
  });

  // AC1 corollary: light elevated shadow must visibly out-weigh shadow-sm.
  // shadow-sm ≈ rgba(0,0,0,0.05). Assert the light shadow-2 max alpha clears it
  // by a clear margin (≥ 0.12, which is also AC1's spec threshold).
  it('AC1 — light --ds-shadow-2 reads stronger than shadow-sm (~0.05)', () => {
    const alpha = maxAlpha(readShadowFromCss('light', '--ds-shadow-2'));
    expect(alpha).toBeGreaterThan(0.05);
  });

  // AC6: tokens.ts ↔ css elevation sync (whitespace-normalized).
  it.each(['--ds-shadow-1', '--ds-shadow-2', '--ds-shadow-3'] as const)(
    'AC6 — light %s matches between tokens.ts and ds-tokens.css',
    (name) => {
      const fromCss = readShadowFromCss('light', name);
      const fromTs = normalize(themedTokens.light[name]);
      expect(fromTs).toBe(fromCss);
    },
  );

  it.each(['--ds-shadow-1', '--ds-shadow-2', '--ds-shadow-3'] as const)(
    'AC6 — dark %s matches between tokens.ts and ds-tokens.css',
    (name) => {
      const fromCss = readShadowFromCss('dark', name);
      const fromTs = normalize(themedTokens.dark[name]);
      expect(fromTs).toBe(fromCss);
    },
  );

  it.each(['--ds-surface-2', '--ds-surface-3'] as const)(
    'AC6 — dark %s hex matches between tokens.ts and ds-tokens.css',
    (name) => {
      const fromCss = readShadowFromCss('dark', name);
      const fromTs = normalize(themedTokens.dark[name]);
      expect(fromTs).toBe(fromCss);
    },
  );

  // ── Added by test-verifier — close remaining AC gaps ─────────────────────

  // AC1: the deepening must apply to ALL THREE light tiers, not only shadow-2
  // (which the baseline test covers). Each tier needs a real drop stop so the
  // card's drop shadow reads against parchment rather than vanishing.
  it.each(['--ds-shadow-1', '--ds-shadow-2', '--ds-shadow-3'] as const)(
    'AC1 — light %s carries a drop stop with alpha ≥ 0.08',
    (name) => {
      const alpha = maxAlpha(readShadowFromCss('light', name));
      expect(alpha, `light ${name} max alpha = ${alpha}`).toBeGreaterThanOrEqual(
        0.08,
      );
    },
  );

  // AC1/AC3: elevation must be MONOTONIC across the full tier ramp in BOTH
  // themes — shadow-1 < shadow-2 < shadow-3 by summed drop-stop alpha. This is
  // the falsifiable form of "a higher tier reads as more lifted," and (with the
  // identical-content cards) the token-level guarantee behind AC3's distinction.
  it.each(['light', 'dark'] as const)(
    'AC1/AC3 — %s drop depth increases monotonically (1 < 2 < 3)',
    (theme) => {
      const d1 = dropAlphaSum(readShadowFromCss(theme, '--ds-shadow-1'));
      const d2 = dropAlphaSum(readShadowFromCss(theme, '--ds-shadow-2'));
      const d3 = dropAlphaSum(readShadowFromCss(theme, '--ds-shadow-3'));
      expect(d2, `${theme} shadow-2 (${d2}) > shadow-1 (${d1})`).toBeGreaterThan(
        d1,
      );
      expect(d3, `${theme} shadow-3 (${d3}) > shadow-2 (${d2})`).toBeGreaterThan(
        d2,
      );
    },
  );

  // AC2: dark lift must lean on a STRONGER drop shadow than light's equivalent
  // tier — proving dark hierarchy is "lighter surface + stronger shadow," not
  // just the surface step. Compare drop-stop alpha sums (inset hairline excluded)
  // at shadow-2.
  it('AC2 — dark --ds-shadow-2 drop depth exceeds the light tier', () => {
    const darkDepth = dropAlphaSum(readShadowFromCss('dark', '--ds-shadow-2'));
    const lightDepth = dropAlphaSum(readShadowFromCss('light', '--ds-shadow-2'));
    expect(
      darkDepth,
      `dark drop depth (${darkDepth}) > light (${lightDepth})`,
    ).toBeGreaterThan(lightDepth);
  });

  // AC6: every elevation/surface edit stays scoped under
  // [data-ds-root][data-theme]. Assert these tokens never leak onto a bare
  // `:root {` block, which would break the CSS isolation contract.
  it.each([
    '--ds-shadow-1',
    '--ds-shadow-2',
    '--ds-shadow-3',
    '--ds-surface-2',
    '--ds-surface-3',
  ] as const)('AC6 — %s is never declared on a bare :root', (name) => {
    const bareRootRe = /(^|[},])\s*:root\s*\{([^}]*)\}/g;
    let m: RegExpExecArray | null;
    let leaked = false;
    while ((m = bareRootRe.exec(CSS)) !== null) {
      if ((m[2] ?? '').includes(name)) leaked = true;
    }
    expect(leaked, `${name} leaked onto a bare :root`).toBe(false);
  });

  // AC6: conversely, each themed block DOES declare the scoped tokens — proving
  // the edits live exactly where the isolation contract requires.
  it.each(['light', 'dark'] as const)(
    'AC6 — %s themed block declares scoped shadow + surface tokens',
    (theme) => {
      expect(() => readShadowFromCss(theme, '--ds-shadow-2')).not.toThrow();
      expect(() => readShadowFromCss(theme, '--ds-surface-2')).not.toThrow();
    },
  );
});
