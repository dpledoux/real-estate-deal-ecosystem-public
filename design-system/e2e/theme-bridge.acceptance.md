# Acceptance Ledger — REA-10

**Story:** Browser-level computed-style tests for theme mapping + reduced-motion.

**Premise:** Replace two tautological jsdom tests with Playwright browser assertions that
read `getComputedStyle` against the actually-loaded `ds-tokens.css` in both themes, so
deleting the underlying CSS rules would fail a test.

## Coverage map

| AC | Description | Proven by | CSS rule that, if deleted, fails the test |
|----|-------------|-----------|--------------------------------------------|
| AC1 | Two stale describe blocks (`shadcn vars resolve non-empty`, `reduced motion collapses durations`) removed from `src/__tests__/design-system.test.tsx` | Static: neither block remains in the jsdom file; remaining blocks are REA-5 mount + catalog + toggle tests | n/a (deletion) |
| AC2 | `e2e/theme-bridge.spec.ts` exists with T1–T4 | T1 (`theme bridge — light`), T2 (`theme bridge — dark`), T3 (`reduced motion`), T4 (`motion defaults`) | n/a (presence) |
| AC3 | Each test exercises `getComputedStyle` against live `ds-tokens.css` — would FAIL if CSS deleted | `readVar()` calls `getComputedStyle(root).getPropertyValue(...)` in page context | see per-test below |
| AC4 | `npm run test` (vitest) + `npm run test:e2e` (Playwright) both pass | Full suite runs | n/a |

## Per-test detail (AC3)

- **T1 — bridge vars light:** asserts `--primary` === `--ds-accent`, `--background` === `--ds-bg`,
  `--border` === `--ds-border`, each non-empty. Fails if the light-theme shadcn bridge mappings
  (`ds-tokens.css` lines ~300–318) are deleted.
- **T2 — bridge re-resolve dark:** toggles to dark via the gallery button, asserts `--primary` ===
  `--ds-accent` in dark AND that the resolved value differs from light. Fails if the dark bridge
  mappings (lines ~229–247) or the dark accent value are deleted.
- **T3 — reduced-motion collapse:** under `reducedMotion: 'reduce'`, asserts all three
  `--ds-duration-*` compute to `0ms`. Fails if the `@media (prefers-reduced-motion: reduce)`
  override block (lines ~324–330) is deleted.
- **T4 — motion defaults:** without reduced motion, asserts durations are `150ms / 220ms / 320ms`.
  Fails if the theme-invariant motion tokens (lines ~163–165) are deleted.

## Result

See test-verifier report posted to Linear. All four ACs verified against live CSS.
