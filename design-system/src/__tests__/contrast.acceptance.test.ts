import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERSONA_TOKENS } from '../tokens';
import { contrastRatio, parseThemeTokens } from './contrast-helpers';

/**
 * ACCEPTANCE — REA-11
 *
 * Story: "DS foundations: automated AA-contrast assertion for token pairs."
 * AC: Add an automated contrast-ratio check (text/surface, accent-fg/accent,
 * persona-on-surface) for both light and dark themes asserting ≥ WCAG AA
 * (4.5 body / 3.0 large), failing the build on regression.
 *
 * This file is INDEPENDENT verification of the same user-facing guarantee.
 * Rather than re-running contrast.test.ts, it freshly parses the SHIPPED
 * ds-tokens.css and asserts the WCAG thresholds itself, the way an auditor
 * would. If a future commit weakens a token, this suite goes red and the build
 * fails — which is the regression-gate AC.
 */

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = resolve(here, '../styles/ds-tokens.css');
const CSS = readFileSync(cssPath, 'utf-8');

const THEMES = ['light', 'dark'] as const;
const AA_BODY = 4.5; // WCAG AA, normal-size text
const AA_LARGE = 3.0; // WCAG AA, large text / UI component

// Resolve each theme's hex tokens once from the real, shipped CSS file.
const TOKENS: Record<(typeof THEMES)[number], Record<string, string>> = {
  light: parseThemeTokens(CSS, 'light'),
  dark: parseThemeTokens(CSS, 'dark'),
};

function token(theme: (typeof THEMES)[number], key: string): string {
  const value = TOKENS[theme][key];
  if (value === undefined) {
    throw new Error(`AC: token ${key} is missing from the ${theme} theme`);
  }
  return value;
}

// ── AC 1: text on surface ≥ 4.5 in both themes ───────────────────────────────
describe.each(THEMES)('AC1 — body text contrast (%s)', (theme) => {
  it('--ds-text on --ds-surface is at least AA body (4.5:1)', () => {
    const fg = token(theme, '--ds-text');
    const bg = token(theme, '--ds-surface');
    const ratio = contrastRatio(fg, bg);
    expect(
      ratio,
      `${theme}: --ds-text(${fg}) on --ds-surface(${bg}) = ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(AA_BODY);
  });
});

// ── AC 2: accent-fg on accent ≥ 4.5 in both themes ───────────────────────────
describe.each(THEMES)('AC2 — accent button text contrast (%s)', (theme) => {
  it('--ds-accent-fg on --ds-accent is at least AA body (4.5:1)', () => {
    const fg = token(theme, '--ds-accent-fg');
    const bg = token(theme, '--ds-accent');
    const ratio = contrastRatio(fg, bg);
    expect(
      ratio,
      `${theme}: --ds-accent-fg(${fg}) on --ds-accent(${bg}) = ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(AA_BODY);
  });
});

// ── AC 3: every persona accent on surface ≥ 3.0 in both themes ────────────────
describe.each(THEMES)('AC3 — persona-on-surface contrast (%s)', (theme) => {
  it('the persona accent catalog is checked (sponsor, investor, lp, broker, lender, attorney, title)', () => {
    expect(PERSONA_TOKENS).toHaveLength(7);
  });

  it.each(PERSONA_TOKENS.map((p) => [p.id, p.token] as const))(
    'persona %s (%s) on --ds-surface is at least AA large/UI (3.0:1)',
    (_id, tokenKey) => {
      const fg = token(theme, tokenKey);
      const bg = token(theme, '--ds-surface');
      const ratio = contrastRatio(fg, bg);
      expect(
        ratio,
        `${theme}: ${tokenKey}(${fg}) on --ds-surface(${bg}) = ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(AA_LARGE);
    },
  );
});

// ── AC 4: regression-gate direction — a weakened pair MUST fail the threshold ─
describe('AC4 — the guard fails on a weakened pair (regression gate)', () => {
  it('a 1:1 pair (#fff on #fff) is below the AA body threshold', () => {
    const ratio = contrastRatio('#ffffff', '#ffffff');
    expect(ratio).toBeCloseTo(1, 5);
    expect(ratio).toBeLessThan(AA_BODY);
    // The assertion the suite uses (>= 4.5) would therefore throw on this pair,
    // proving the gate is oriented to catch regressions, not mask them.
    expect(() =>
      expect(ratio).toBeGreaterThanOrEqual(AA_BODY),
    ).toThrowError();
  });

  it('a near-AA-miss pair (#777 on #fff ≈ 4.48) is rejected by the 4.5 gate', () => {
    const ratio = contrastRatio('#777777', '#ffffff');
    expect(ratio).toBeLessThan(AA_BODY);
  });
});

// ── AC 5 & 6: helper correctness (anchors the math) ───────────────────────────
describe('AC5/AC6 — contrastRatio math is correct', () => {
  it('AC5: white on black is 21:1', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1);
  });

  it('AC5: ratio is order-independent (black on white is also 21:1)', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
  });

  it('AC6: identical shorthand colors are 1:1', () => {
    expect(contrastRatio('#aaa', '#aaa')).toBeCloseTo(1, 3);
  });

  it('AC6: shorthand expands to match full hex (#aaa === #aaaaaa)', () => {
    expect(contrastRatio('#aaa', '#aaaaaa')).toBeCloseTo(1, 5);
  });
});
