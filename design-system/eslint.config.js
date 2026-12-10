import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

/**
 * Standalone design-system lint config.
 *
 * NO-INLINE-STYLES GUARD (load-bearing, REA-5):
 * The `no-restricted-syntax` rule below forbids the JSX `style` attribute
 * outright. We use core ESLint's AST selector instead of pulling in
 * `eslint-plugin-react` purely for `react/forbid-dom-props` — same effect, zero
 * new dependency.
 *
 * DOCUMENTED ESCAPE HATCH:
 * The ONLY legitimate inline style is binding a *dynamic runtime value* to a CSS
 * custom property (e.g. a swatch that must paint an arbitrary token's literal
 * color: `style={{ '--swatch': value }}`, consumed via a utility class). When you
 * hit that case, opt out on the single line with:
 *   {/* eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge, not a literal design value *\/}
 * Never use it to set a literal padding/color/size — that is a design-system gap
 * to fix in tokens, not to paper over inline.
 */
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="style"]',
          message:
            'No inline styles in the design system. Use Tailwind utilities mapped to tokens. The only exception is binding a dynamic runtime value to a CSS custom property — opt out per-line with `// eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge`.',
        },
      ],
    },
  },
]);
