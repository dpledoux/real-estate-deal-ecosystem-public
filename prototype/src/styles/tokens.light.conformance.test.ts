/**
 * REA-88 — App-level design tokens gain a complete light-mode set.
 *
 * ACCEPTANCE tests (test-verifier). Proves the user story from the outside by
 * reading the REAL CSS source files — not a behavior heuristic. These tokens are
 * the source of visual truth for the prototype's light theme, so the gate is the
 * actual DS token values (assert the real hex, `0`/heuristics forbidden).
 *
 * Coverage map (one assertion-block per acceptance criterion):
 *   AC1  — light block covers 100% of the dark `--color-*` keys (set ⊇ dark set)
 *   AC1b — selector is EXACTLY [data-ds-root][data-theme='light'] (no @media, no :root)
 *   AC1c — cascade proof: representative tokens differ light vs dark + are valid hex
 *   AC2  — light values are sourced from ds-tokens.css + design-system.html documents the block
 *   AC3  — dark `:root` is unchanged (existing dark conformance stays green)
 *   AC3b — REA-35 invariant: theme is NEVER written to the <html> element
 *
 * Plus ONE expected-failure (`it.fails`) forward-sensor: when the design doc's
 * light block becomes machine-readable CSS (today it is an HTML comment), the
 * doc-automation gap is closed and that test flips green — the signal to adopt.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// ── Read the actual files (proof over trust) ────────────────────────────────
const tokensCSS = readFileSync(resolve(__dirname, 'tokens.css'), 'utf-8');
const dsTokensCSS = readFileSync(
  resolve(__dirname, '../../../design-system/src/styles/ds-tokens.css'),
  'utf-8',
);
const designSystemHTML = readFileSync(
  resolve(__dirname, '../../../design/design-system.html'),
  'utf-8',
);

// ── Parsing helpers ─────────────────────────────────────────────────────────

/**
 * Return the body text of the FIRST `:root { ... }` block, brace-balanced so a
 * nested rule could not truncate it (the dark token block has no nesting today,
 * but balance keeps the parser honest).
 */
function extractFirstRootBlock(css: string): string {
  const start = css.indexOf(':root {');
  if (start === -1) throw new Error('no :root block found in tokens.css');
  const bodyStart = css.indexOf('{', start) + 1;
  return balancedBody(css, bodyStart);
}

/**
 * Return the body text of the `[data-ds-root][data-theme='light'] { ... }`
 * block, brace-balanced (the ds-tokens.css light block nests a [data-slot]
 * rule, so a naive `indexOf('}')` would truncate it — balance is required).
 */
function extractLightBlock(css: string): string {
  const sel = "[data-ds-root][data-theme='light']";
  const start = css.indexOf(sel);
  if (start === -1) throw new Error(`no ${sel} block found`);
  const bodyStart = css.indexOf('{', start) + 1;
  return balancedBody(css, bodyStart);
}

/** Walk from `bodyStart` collecting chars until the matching close brace. */
function balancedBody(css: string, bodyStart: number): string {
  let depth = 1;
  let i = bodyStart;
  for (; i < css.length && depth > 0; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') depth--;
  }
  return css.slice(bodyStart, i - 1);
}

/** Extract the set of `--color-*` property NAMES declared in a CSS block body. */
function colorTokenNames(blockBody: string): Set<string> {
  return new Set(blockBody.match(/--color-[\w-]+(?=\s*:)/g) ?? []);
}

/** Read the hex value of a single custom property out of a block body. */
function readTokenValue(blockBody: string, token: string): string | undefined {
  const m = blockBody.match(
    new RegExp(`${token}\\s*:\\s*(#[0-9a-fA-F]{3,8})`),
  );
  return m?.[1]?.toLowerCase();
}

const HEX = /^#[0-9a-fA-F]{3,8}$/;

// ── Pre-parse the blocks once ───────────────────────────────────────────────
const darkRootBody = extractFirstRootBlock(tokensCSS);
const lightAppBody = extractLightBlock(tokensCSS);
const lightDsBody = extractLightBlock(dsTokensCSS);

// ════════════════════════════════════════════════════════════════════════════
// AC1 — Light block covers 100% of the dark `--color-*` keys
// ════════════════════════════════════════════════════════════════════════════
describe('AC1 — light block covers every dark --color-* token', () => {
  const darkKeys = colorTokenNames(darkRootBody);
  const lightKeys = colorTokenNames(lightAppBody);

  it('finds the expected dark --color-* tokens to compare against', () => {
    // Sanity: the dark :root really does declare the app color tokens, so the
    // superset check below is meaningful (not comparing against an empty set).
    expect(darkKeys.size).toBeGreaterThanOrEqual(20);
    for (const k of [
      '--color-bg',
      '--color-surface',
      '--color-surface-2',
      '--color-surface-3',
      '--color-border',
      '--color-border-soft',
      '--color-text',
      '--color-text-muted',
      '--color-text-dim',
    ]) {
      expect(darkKeys.has(k)).toBe(true);
    }
  });

  it('light set ⊇ dark set — every dark --color-* token has a light value', () => {
    const missing = [...darkKeys].filter((k) => !lightKeys.has(k));
    expect(missing).toEqual([]);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC1b — Selector is EXACTLY [data-ds-root][data-theme='light']
// ════════════════════════════════════════════════════════════════════════════
describe("AC1b — selector is exactly [data-ds-root][data-theme='light']", () => {
  it("tokens.css contains the exact selector [data-ds-root][data-theme='light']", () => {
    expect(tokensCSS).toContain("[data-ds-root][data-theme='light']");
  });

  it('tokens.css does NOT use a prefers-color-scheme media query for the light theme', () => {
    expect(tokensCSS).not.toMatch(/@media\s*\(\s*prefers-color-scheme/);
  });

  it('the light override does NOT live on a bare :root (light hex never appears in :root)', () => {
    // The dark :root must not carry the parchment background; if it did, the
    // app would render light unconditionally. Assert the light bg hex is absent
    // from the dark :root body.
    expect(darkRootBody).not.toContain('#f5f0e6');
    // And the light block's selector is the attribute selector, not :root.
    expect(tokensCSS).not.toMatch(/:root\s*\{[^}]*--color-bg:\s*#f5f0e6/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC1c — Cascade proof: representative tokens flip between dark and light
// ════════════════════════════════════════════════════════════════════════════
describe('AC1c — tokens actually differ between dark and light', () => {
  const representative = [
    '--color-bg',
    '--color-text',
    '--color-surface',
    '--color-border',
  ];

  it.each(representative)('%s has distinct, valid hex values per theme', (token) => {
    const dark = readTokenValue(darkRootBody, token);
    const light = readTokenValue(lightAppBody, token);
    expect(dark, `${token} dark value`).toMatch(HEX);
    expect(light, `${token} light value`).toMatch(HEX);
    expect(light, `${token} should flip in light mode`).not.toBe(dark);
  });

  it('matches the documented dark→light flips for the canonical tokens', () => {
    expect(readTokenValue(darkRootBody, '--color-bg')).toBe('#1a1a1a');
    expect(readTokenValue(lightAppBody, '--color-bg')).toBe('#f5f0e6');
    expect(readTokenValue(darkRootBody, '--color-text')).toBe('#ebe8df');
    expect(readTokenValue(lightAppBody, '--color-text')).toBe('#1e1b16');
    expect(readTokenValue(lightAppBody, '--color-surface')).toBe('#fffdf9');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC2 — Light values are sourced from ds-tokens.css (the DS source of truth)
// ════════════════════════════════════════════════════════════════════════════
describe('AC2 — app light values equal the ds-tokens.css light ramp', () => {
  // DS token → App token. --color-neutral has no --ds-neutral counterpart and is
  // expected to mirror --ds-text-dim (#7a7363) — handled as a separate case.
  const DS_TO_APP: Array<[string, string]> = [
    ['--ds-bg', '--color-bg'],
    ['--ds-surface', '--color-surface'],
    ['--ds-surface-2', '--color-surface-2'],
    ['--ds-surface-3', '--color-surface-3'],
    ['--ds-border', '--color-border'],
    ['--ds-border-soft', '--color-border-soft'],
    ['--ds-text', '--color-text'],
    ['--ds-text-muted', '--color-text-muted'],
    ['--ds-text-dim', '--color-text-dim'],
    ['--ds-accent', '--color-accent'],
    ['--ds-accent-hover', '--color-accent-hover'],
    ['--ds-sponsor', '--color-sponsor'],
    ['--ds-investor', '--color-investor'],
    ['--ds-broker', '--color-broker'],
    ['--ds-lender', '--color-lender'],
    ['--ds-attorney', '--color-attorney'],
    ['--ds-title', '--color-title'],
    ['--ds-success', '--color-success'],
    ['--ds-warn', '--color-warn'],
    ['--ds-danger', '--color-danger'],
    ['--ds-info', '--color-info'],
  ];

  it.each(DS_TO_APP)('%s (DS) === %s (app) in the light ramp', (dsTok, appTok) => {
    const dsValue = readTokenValue(lightDsBody, dsTok);
    const appValue = readTokenValue(lightAppBody, appTok);
    expect(dsValue, `${dsTok} should exist in ds-tokens.css light block`).toMatch(HEX);
    expect(appValue, `${appTok} should exist in tokens.css light block`).toMatch(HEX);
    expect(appValue).toBe(dsValue);
  });

  it('--color-neutral mirrors --ds-text-dim (#7a7363) since there is no --ds-neutral', () => {
    expect(readTokenValue(lightDsBody, '--ds-text-dim')).toBe('#7a7363');
    expect(readTokenValue(lightAppBody, '--color-neutral')).toBe('#7a7363');
  });

  it('design-system.html documents the light-mode token block', () => {
    // AC2 requires the design doc to carry the light block (even if, today, as a
    // documented comment — see the it.fails forward-sensor below).
    expect(designSystemHTML).toContain("[data-ds-root][data-theme='light']");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3 — Dark mode unchanged (existing dark conformance stays green)
// ════════════════════════════════════════════════════════════════════════════
describe('AC3 — dark :root is unchanged', () => {
  it('--color-bg: #1a1a1a still in :root', () => {
    expect(readTokenValue(darkRootBody, '--color-bg')).toBe('#1a1a1a');
  });

  it('--color-text: #ebe8df still in :root', () => {
    expect(readTokenValue(darkRootBody, '--color-text')).toBe('#ebe8df');
  });

  it('--color-surface still holds a dark hex in :root', () => {
    const surface = readTokenValue(darkRootBody, '--color-surface');
    expect(surface, '--color-surface dark value').toMatch(HEX);
    // It is the dark surface, NOT the light parchment surface.
    expect(surface).not.toBe('#fffdf9');
    expect(surface).toBe('#232323');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3b — REA-35 invariant: theme is NEVER stamped on the <html> element
// ════════════════════════════════════════════════════════════════════════════
describe('AC3b — no data-theme write on the html element (REA-35 invariant)', () => {
  it('tokens.css does not target html[data-theme or touch document.documentElement', () => {
    expect(tokensCSS).not.toContain('html[data-theme');
    expect(tokensCSS).not.toContain('document.documentElement');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// EXPECTED-FAILURE SEED (forward-sensor) — red on `main` today, by design.
// When design-system.html's light block becomes real, machine-readable CSS
// (it is an HTML comment today), this flips green: the signal that the
// doc-automation gap is closed. Recorded in the evidence file.
// ════════════════════════════════════════════════════════════════════════════
describe('expected-failure — design doc light block is machine-readable CSS', () => {
  /**
   * Parse the design-system.html light block as LIVE CSS (i.e. NOT inside an
   * HTML comment). Today the block is wrapped in `<!-- ... -->`, so a
   * comment-stripped read yields nothing parseable and this returns an empty map.
   */
  function extractLightBlockFromHTML(html: string): Record<string, string> {
    // Strip HTML comments first — a documented-but-commented block must NOT count.
    const liveHTML = html.replace(/<!--[\s\S]*?-->/g, '');
    const sel = "[data-ds-root][data-theme='light']";
    const start = liveHTML.indexOf(sel);
    if (start === -1) return {};
    const bodyStart = liveHTML.indexOf('{', start) + 1;
    const body = balancedBody(liveHTML, bodyStart);
    return tokenMap(body);
  }

  function tokenMap(blockBody: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const name of colorTokenNames(blockBody)) {
      const v = readTokenValue(blockBody, name);
      if (v) out[name] = v;
    }
    return out;
  }

  it.fails(
    'design-system.html live light CSS is byte-identical to the app light ramp',
    () => {
      const htmlLightValues = extractLightBlockFromHTML(designSystemHTML);
      const appLightValues = tokenMap(lightAppBody);
      // Today htmlLightValues is {} (block is an HTML comment) → not equal → fails.
      expect(htmlLightValues).toEqual(appLightValues);
    },
  );
});
