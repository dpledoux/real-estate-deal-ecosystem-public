import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { compile } from 'tailwindcss';

/**
 * REGRESSION GUARD (REA-13) — dead Tailwind animation utilities.
 *
 * The shadcn overlays (Dialog, Sheet, Tooltip, Popover) and Accordion in
 * `src/ui/` reference `animate-in` / `animate-out` and
 * `animate-accordion-up` / `animate-accordion-down`. Before this fix those
 * utilities were never defined — no keyframes, no class declarations — so
 * overlays popped in/out instantly and accordions never animated.
 *
 * FIX: `@import 'tw-animate-css';` in `ds-tokens.css` (a v4-compatible,
 * CSS-only replacement for `tailwindcss-animate`). These tests feed the
 * gallery's own `ds-tokens.css` to Tailwind's programmatic `compile()` and
 * assert that the animation keyframes and class declarations are actually
 * EMITTED — not merely that the import line exists.
 *
 * Mirrors the harness in `spacing-scale.test.ts`, extended so the bare
 * `tw-animate-css` import specifier resolves to its dist stylesheet (the
 * package only exposes a `style` export condition, so it cannot be reached
 * via plain `require.resolve`; we resolve it from the package's installed
 * location instead).
 */

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = resolve(here, '..', '..');
const cssPath = resolve(here, '../styles/ds-tokens.css');
const requireFromHere = createRequire(import.meta.url);

// `tw-animate-css` ships CSS only and exposes its entry through a `style`
// export condition, and blocks subpath resolution entirely, so it cannot be
// reached via `require.resolve`. Resolve its installed dist stylesheet by
// checking both possible locations: this package's own node_modules
// (non-hoisted) OR the workspace-root node_modules (npm workspace hoisting).
const twAnimateCssNested = resolve(
  packageDir,
  'node_modules/tw-animate-css/dist/tw-animate.css',
);
const twAnimateCssHoisted = resolve(
  packageDir,
  '../node_modules/tw-animate-css/dist/tw-animate.css',
);
const twAnimateCssPath = existsSync(twAnimateCssNested)
  ? twAnimateCssNested
  : twAnimateCssHoisted;

async function buildCss(candidates: string[]): Promise<string> {
  const source = readFileSync(cssPath, 'utf8');
  const compiler = await compile(source, {
    base: packageDir,
    loadStylesheet: async (id: string, base: string) => {
      // Resolve Tailwind's own entrypoint from the installed package.
      if (id === 'tailwindcss') {
        const path = requireFromHere.resolve('tailwindcss/index.css');
        return {
          path,
          base: dirname(path),
          content: readFileSync(path, 'utf8'),
        };
      }
      // Resolve the animation library's dist stylesheet (CSS-only package).
      if (id === 'tw-animate-css') {
        return {
          path: twAnimateCssPath,
          base: dirname(twAnimateCssPath),
          content: readFileSync(twAnimateCssPath, 'utf8'),
        };
      }
      const path = resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  return compiler.build(candidates);
}

describe('REA-13 — animation utilities are emitted (dead-utility regression guard)', () => {
  it('emits the accordion-down keyframe when animate-accordion-down is used', async () => {
    const css = await buildCss(['animate-accordion-down']);
    expect(css).toContain('.animate-accordion-down');
    expect(css).toMatch(/@keyframes accordion-down/);
  });

  it('emits the accordion-up keyframe when animate-accordion-up is used', async () => {
    const css = await buildCss(['animate-accordion-up']);
    expect(css).toContain('.animate-accordion-up');
    expect(css).toMatch(/@keyframes accordion-up/);
  });

  it('emits a non-empty .animate-in class (was dead before)', async () => {
    const css = await buildCss(['animate-in']);
    const match = css.match(/\.animate-in\s*\{([^}]*)\}/);
    expect(match, '.animate-in must be emitted').not.toBeNull();
    expect((match?.[1] ?? '').trim()).not.toBe('');
  });

  it('emits a non-empty .animate-out class (was dead before)', async () => {
    const css = await buildCss(['animate-out']);
    const match = css.match(/\.animate-out\s*\{([^}]*)\}/);
    expect(match, '.animate-out must be emitted').not.toBeNull();
    expect((match?.[1] ?? '').trim()).not.toBe('');
  });

  it('emits the enter keyframe when fade-in-0 + zoom-in-95 ride on animate-in', async () => {
    const css = await buildCss(['animate-in', 'fade-in-0', 'zoom-in-95']);
    expect(css).toMatch(/@keyframes enter/);
    expect(css).toContain('.fade-in-0');
    expect(css).toContain('.zoom-in-95');
  });

  it('slide-in-from-right sets the --tw-enter-translate-x custom property', async () => {
    const css = await buildCss(['slide-in-from-right']);
    expect(css).toMatch(/--tw-enter-translate-x/);
  });
});
