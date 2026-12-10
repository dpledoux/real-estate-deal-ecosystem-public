import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { PERSONA_TOKENS } from '../tokens';
import { contrastRatio, parseThemeTokens } from './contrast-helpers';

/**
 * AUTOMATED AA CONTRAST GUARD (REA-11)
 *
 * Reads the real `ds-tokens.css` and asserts WCAG thresholds for both themes:
 *   - --ds-text on --ds-surface            ≥ 4.5:1  (body text, AA)
 *   - --ds-accent-fg on --ds-accent        ≥ 4.5:1  (accent button text, AA)
 *   - each persona accent on --ds-surface  ≥ 3.0:1  (UI component, AA)
 *
 * Runs in the default node environment (NO jsdom) — it only parses CSS text and
 * does arithmetic. If any token pair drops below threshold, the build goes red.
 */

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = resolve(here, '../styles/ds-tokens.css');
const CSS = readFileSync(cssPath, 'utf-8');

const THEMES = ['light', 'dark'] as const;
const AA_TEXT = 4.5;
const AA_LARGE_UI = 3.0;

describe('contrast helper sanity', () => {
  it('white-on-black is 21:1', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1);
  });

  it('identical colors are 1:1', () => {
    expect(contrastRatio('#888888', '#888888')).toBeCloseTo(1, 5);
  });
});

describe.each(THEMES)('AA contrast — %s theme', (theme) => {
  let tokens: Record<string, string>;

  beforeAll(() => {
    tokens = parseThemeTokens(CSS, theme);
  });

  const required = (key: string): string => {
    const value = tokens[key];
    if (value === undefined) {
      throw new Error(`token ${key} missing from ${theme} theme`);
    }
    return value;
  };

  it('--ds-text on --ds-surface ≥ 4.5:1', () => {
    const fg = required('--ds-text');
    const bg = required('--ds-surface');
    const ratio = contrastRatio(fg, bg);
    expect(
      ratio,
      `--ds-text(${fg}) on --ds-surface(${bg}) = ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('--ds-accent-fg on --ds-accent ≥ 4.5:1', () => {
    const fg = required('--ds-accent-fg');
    const bg = required('--ds-accent');
    const ratio = contrastRatio(fg, bg);
    expect(
      ratio,
      `--ds-accent-fg(${fg}) on --ds-accent(${bg}) = ${ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  const personaEntries = PERSONA_TOKENS.map(
    ({ token }) => [token, token] as const,
  );

  it.each(personaEntries)(
    'persona %s on --ds-surface ≥ 3.0:1',
    (_label, tokenKey) => {
      const hex = required(tokenKey);
      const bg = required('--ds-surface');
      const ratio = contrastRatio(hex, bg);
      expect(
        ratio,
        `${tokenKey}(${hex}) on --ds-surface(${bg}) = ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(AA_LARGE_UI);
    },
  );
});
