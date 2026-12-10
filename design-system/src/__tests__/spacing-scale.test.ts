import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { compile } from 'tailwindcss';

/**
 * REGRESSION GUARD (REA-5) — the spacing-scale bug, asserted against the REAL
 * Tailwind v4 build pipeline (not jsdom, which never evaluates compiled CSS).
 *
 * We feed the gallery's own `ds-tokens.css` to Tailwind's programmatic
 * `compile()` and ask it to generate the exact utilities shadcn Card relies on
 * (`p-6`, `px-6`, `py-6`, `gap-6`, `gap-2`). We then assert:
 *
 *   1. The `--spacing` base IS emitted to `:root` (the previous build dropped
 *      it by authoring the whole theme as `@theme inline`, which substitutes
 *      values and never emits them — so `calc(var(--spacing) * N)` resolved to
 *      0px and shadcn padding collapsed).
 *   2. `p-6` compiles to `padding: calc(var(--spacing) * 6)` → 1.5rem / 24px.
 *
 * If someone reintroduces the bug (moves `--spacing` back into `@theme inline`
 * or removes it), `--spacing` disappears from `:root` and this test fails.
 */

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = resolve(here, '..');
const cssPath = resolve(here, '../styles/ds-tokens.css');
const requireFromHere = createRequire(import.meta.url);

// `tw-animate-css` (imported by ds-tokens.css) ships CSS only behind a `style`
// export condition and blocks subpath resolution, so it cannot be reached via
// `require.resolve`. Resolve its installed dist stylesheet by checking both
// possible locations: this package's own node_modules (non-hoisted) OR the
// workspace-root node_modules (npm workspace hoisting).
const twAnimateCssNested = resolve(
  here,
  '../../node_modules/tw-animate-css/dist/tw-animate.css',
);
const twAnimateCssHoisted = resolve(
  here,
  '../../../node_modules/tw-animate-css/dist/tw-animate.css',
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

describe('REA-5 — spacing scale is generated (padding regression guard)', () => {
  it('emits a non-zero --spacing base', async () => {
    const css = await buildCss(['p-6']);
    const match = css.match(/--spacing:\s*([^;]+);/);
    expect(match, '--spacing must be emitted by the build').not.toBeNull();
    const value = (match?.[1] ?? '').trim();
    expect(value).not.toBe('');
    expect(value).not.toBe('0');
    expect(value).not.toBe('0px');
    expect(value).toBe('0.25rem');
  });

  it('p-6 compiles to calc(var(--spacing) * 6) (= 1.5rem / 24px)', async () => {
    const css = await buildCss(['p-6']);
    expect(css).toContain('.p-6');
    expect(css).toMatch(/padding:\s*calc\(var\(--spacing\)\s*\*\s*6\)/);
  });

  it('the shadcn Card utility set (px-6, py-6, gap-6, gap-2) all generate non-zero spacing', async () => {
    const css = await buildCss(['px-6', 'py-6', 'gap-6', 'gap-2']);
    expect(css).toMatch(/padding-inline:\s*calc\(var\(--spacing\)\s*\*\s*6\)/);
    expect(css).toMatch(/padding-block:\s*calc\(var\(--spacing\)\s*\*\s*6\)/);
    expect(css).toMatch(/gap:\s*calc\(var\(--spacing\)\s*\*\s*6\)/);
    expect(css).toMatch(/gap:\s*calc\(var\(--spacing\)\s*\*\s*2\)/);
  });
});
