/**
 * REA-89 — S2: the /loi page re-themes with the shell (no half-dark page).
 *
 * ACCEPTANCE tests (test-verifier). Proves the user story from the OUTSIDE by
 * reading the REAL CSS source + the LOI component sources — not a behavior
 * heuristic. The design-system is the source of visual truth, so the gate is
 * the ACTUAL DS token values (assert the real hex; `0`/`padding ≠ 0` heuristics
 * are forbidden). A surface pinned to a dark token, or a stray literal, must
 * FAIL here — it cannot slip through a behavior-only test.
 *
 * Coverage map (one assertion-block per acceptance criterion):
 *   AC3a — the LOI stage root background is exactly `var(--color-bg)` (re-themes
 *          via the token, never a pinned literal)
 *   AC3b — dark `--color-bg` resolves to the canonical dark canvas #1a1a1a
 *   AC3c — light `--color-bg` resolves to parchment #f5f0e6 (REA-88)
 *   AC3d — light !== dark for --color-bg (the token actually flips)
 *   AC3e — all 5 LOI surface tokens flip dark→light (bg / surface / surface-2 /
 *          border / text)
 *   AC2  — no hardcoded design literals in any of the 3 LOI source files
 *   AC1  — no LOI surface is PINNED to a raw dark token value
 *
 * Plus ONE expected-failure (`it.fails`) forward-sensor: the computed-style
 * resolution path. jsdom does not resolve CSS custom properties, so a
 * getComputedStyle-based assertion is red on `main` today; it flips green when
 * the project gains a real-CSS test environment (e.g. a browser e2e or a
 * happy-dom/CSS-resolving runner) — the signal to adopt.
 *
 * Why source-parsing (not getComputedStyle): jsdom returns the literal
 * `var(--color-bg)` string for `getComputedStyle(...).background` and never
 * resolves the custom property to a hex, so a computed-value gate would be a
 * false-green. We therefore parse the CSS source for the token VALUES and the
 * component source for the token USAGE — the same approach as
 * `src/styles/tokens.light.conformance.test.ts` (reused verbatim).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// ── Read the actual files (proof over trust) ────────────────────────────────
const tokensCSS = readFileSync(
  resolve(__dirname, '../../styles/tokens.css'),
  'utf-8',
);
const loiStageSrc = readFileSync(
  resolve(__dirname, 'LOIStage.tsx'),
  'utf-8',
);
const loiTrackerSrc = readFileSync(
  resolve(__dirname, 'LOITracker.tsx'),
  'utf-8',
);
const ioiSrc = readFileSync(
  resolve(__dirname, 'IndicationOfInterest.tsx'),
  'utf-8',
);

const LOI_SOURCES: Array<[string, string]> = [
  ['LOIStage.tsx', loiStageSrc],
  ['LOITracker.tsx', loiTrackerSrc],
  ['IndicationOfInterest.tsx', ioiSrc],
];

// ── Parsing helpers (reused verbatim from tokens.light.conformance.test.ts) ──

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

/** Body of the FIRST `:root { ... }` block (the dark token ramp). */
function extractFirstRootBlock(css: string): string {
  const start = css.indexOf(':root {');
  if (start === -1) throw new Error('no :root block found in tokens.css');
  const bodyStart = css.indexOf('{', start) + 1;
  return balancedBody(css, bodyStart);
}

/** Body of the `[data-ds-root][data-theme='light'] { ... }` block. */
function extractLightBlock(css: string): string {
  const sel = "[data-ds-root][data-theme='light']";
  const start = css.indexOf(sel);
  if (start === -1) throw new Error(`no ${sel} block found`);
  const bodyStart = css.indexOf('{', start) + 1;
  return balancedBody(css, bodyStart);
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

// Canonical dark canvas values that must NEVER appear as a pinned literal on a
// LOI surface (these are dark-theme-only token VALUES from the :root ramp).
const DARK_SURFACE_HEXES = ['#1a1a1a', '#232323', '#2a2a2a', '#333333', '#3a3a3a'];

// ════════════════════════════════════════════════════════════════════════════
// AC3a — The LOI stage root background re-themes via `var(--color-bg)`
// ════════════════════════════════════════════════════════════════════════════
describe('AC3a — LOI stage root background is var(--color-bg)', () => {
  it('LOIStage.tsx defines the stageRoot background as exactly var(--color-bg)', () => {
    // The stageRoot style object must set `background: 'var(--color-bg)'` so the
    // root surface follows the shell theme rather than a pinned dark literal.
    expect(loiStageSrc).toMatch(
      /stageRoot:\s*\{[\s\S]*?background:\s*'var\(--color-bg\)'/,
    );
  });

  it('the root div carries data-testid="loi-stage-root"', () => {
    // The conformance hook the spec wired — keeps this test anchored to the
    // exact element a future computed-style sensor will read.
    expect(loiStageSrc).toContain('data-testid="loi-stage-root"');
  });

  it('the stage root background is NOT a raw hex/rgba literal', () => {
    const m = loiStageSrc.match(/stageRoot:\s*\{[\s\S]*?background:\s*([^,\n]+)/);
    expect(m?.[1], 'stageRoot.background declaration').toBeDefined();
    const value = m![1]!.trim();
    expect(value).toBe("'var(--color-bg)'");
    expect(value).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(value).not.toMatch(/rgba?\(/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3b — Dark --color-bg resolves to the canonical dark canvas
// ════════════════════════════════════════════════════════════════════════════
describe('AC3b — dark --color-bg === #1a1a1a', () => {
  it('the :root (dark) block sets --color-bg to #1a1a1a', () => {
    expect(readTokenValue(darkRootBody, '--color-bg')).toBe('#1a1a1a');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3c — Light --color-bg resolves to parchment (REA-88)
// ════════════════════════════════════════════════════════════════════════════
describe('AC3c — light --color-bg === #f5f0e6 (parchment)', () => {
  it("the [data-ds-root][data-theme='light'] block sets --color-bg to #f5f0e6", () => {
    expect(readTokenValue(lightAppBody, '--color-bg')).toBe('#f5f0e6');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3d — Light !== Dark for --color-bg
// ════════════════════════════════════════════════════════════════════════════
describe('AC3d — --color-bg flips between dark and light', () => {
  it('the dark and light --color-bg values are different (the token re-themes)', () => {
    const dark = readTokenValue(darkRootBody, '--color-bg');
    const light = readTokenValue(lightAppBody, '--color-bg');
    expect(dark, 'dark --color-bg').toMatch(HEX);
    expect(light, 'light --color-bg').toMatch(HEX);
    expect(light).not.toBe(dark);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC3e — All 5 LOI surface tokens flip dark→light
// ════════════════════════════════════════════════════════════════════════════
describe('AC3e — every LOI surface token flips dark→light', () => {
  const SURFACE_TOKENS = [
    '--color-bg',
    '--color-surface',
    '--color-surface-2',
    '--color-border',
    '--color-text',
  ];

  it.each(SURFACE_TOKENS)(
    '%s exists in both themes with a valid, distinct hex per theme',
    (token) => {
      const dark = readTokenValue(darkRootBody, token);
      const light = readTokenValue(lightAppBody, token);
      expect(dark, `${token} dark value`).toMatch(HEX);
      expect(light, `${token} light value`).toMatch(HEX);
      expect(light, `${token} should flip in light mode`).not.toBe(dark);
    },
  );
});

// ════════════════════════════════════════════════════════════════════════════
// AC2 — No hardcoded design literals in any LOI source file
// ════════════════════════════════════════════════════════════════════════════
describe('AC2 — no hardcoded design literals across the 3 LOI files', () => {
  it.each(LOI_SOURCES)(
    '%s has no hex color literals (HTML char refs &#NNN; excluded)',
    (_name, src) => {
      // `(?<!&)` excludes HTML character references like &#128196; (📄). Any
      // remaining #RGB / #RRGGBB / #RRGGBBAA is a hardcoded design literal.
      const hex = src.match(/(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g) ?? [];
      expect(hex).toEqual([]);
    },
  );

  it.each(LOI_SOURCES)('%s has no rgb()/rgba() literals', (_name, src) => {
    expect(src).not.toMatch(/rgba?\(/);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// AC1 — No LOI surface is PINNED to a raw dark token value
// ════════════════════════════════════════════════════════════════════════════
describe('AC1 — no LOI element is pinned to a dark token value', () => {
  it.each(LOI_SOURCES)(
    '%s never assigns a dark canvas hex to background/color/border',
    (_name, src) => {
      // A pinned dark surface (e.g. `background: '#1a1a1a'`) would render dark
      // even when the shell is light → the half-dark-page bug. Assert none of
      // the dark-ramp hexes appear as a literal property value at all (the
      // AC2 no-hex check already guarantees zero hexes, so this is belt-and-
      // suspenders + a named, intent-revealing failure if one is reintroduced).
      for (const darkHex of DARK_SURFACE_HEXES) {
        expect(src.includes(darkHex), `${darkHex} pinned literal`).toBe(false);
      }
    },
  );
});

// ════════════════════════════════════════════════════════════════════════════
// EXPECTED-FAILURE SEED (forward-sensor) — red on `main` today, by design.
// ════════════════════════════════════════════════════════════════════════════
//
// The real user-facing proof is "the root background, under a live stylesheet,
// resolves to the light surface in light mode and the dark surface in dark
// mode." jsdom (our Vitest DOM) does NOT resolve CSS custom properties — it
// returns the literal `var(--color-bg)` string from getComputedStyle and never
// links the [data-ds-root][data-theme='light'] cascade to the rendered node —
// so this assertion is EXPECTED TO FAIL today. It flips green when the project
// gains a CSS-resolving test environment (a Playwright e2e on /loi, or a
// happy-dom/real-CSS runner). On a model/runtime upgrade this runs first; a
// pass without regression is the adopt signal. Recorded in the evidence file.
describe('expected-failure — computed-style forward sensor', () => {
  it.fails(
    'computed: LOI root background resolves via getComputedStyle under real stylesheet',
    () => {
      // Build a minimal light-themed tree mirroring the real shell boundary
      // (DealPage stamps [data-ds-root][data-theme='light']). In jsdom the CSS
      // var never resolves, so the computed background is NOT a hex → fails.
      const root = document.createElement('div');
      root.setAttribute('data-ds-root', '');
      root.setAttribute('data-theme', 'light');
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'loi-stage-root');
      node.style.background = 'var(--color-bg)';
      root.appendChild(node);
      document.body.appendChild(root);

      const bg = getComputedStyle(node).backgroundColor;
      // EXPECTED TO FAIL: jsdom leaves the var unresolved, so `bg` is '' (or the
      // literal), never the parchment rgb. Flips green under a real CSS engine.
      expect(bg).toBe('rgb(245, 240, 230)'); // #f5f0e6
    },
  );
});
