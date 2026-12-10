# @rede/design-system

Standalone, app-independent design system + **living gallery** for the Real
Estate Deal Ecosystem (REA-5 / REA-9). Runs entirely on its own toolchain — it
does **not** depend on `prototype/`.

```bash
cd design-system
npm install
npm run dev        # serves the live gallery at http://localhost:5173 (5199 under Playwright)
```

## Visual-language thesis

The Deal Hub design language is **expensive**, **dignified**, and
**trustworthy** — a warm parchment canvas, a restrained terracotta accent, a
Fraunces serif display voice over Inter for figures, diffuse multi-stop
elevation, and six per-persona colors so sponsor, investor, broker, lender,
attorney, and title each read their own lane. The full thesis, type scale,
palette, elevation, spacing rhythm, and do/don't guidance are documented live
on the **Overview / Style Guide** page of the gallery.

## The living gallery (five sections)

Navigate the running gallery via the sidebar. Routes are the single source of
truth in [`src/routes.ts`](src/routes.ts) (`DS_NAV`); the router, sidebar, and
tests all import from there — no magic strings.

| Section | Route | What it documents |
|---|---|---|
| Overview / Style Guide | `/` | Thesis, typeface & scale, color & persona palette, elevation, spacing rhythm, do/don't |
| Foundations | `/foundations` | Every token group rendered live from `src/tokens.ts` |
| Forms & Navigation | `/forms-and-nav` | Form + nav primitives, all states, with usage notes |
| Surfaces, Feedback & Data | `/surfaces-feedback-data` | Containment, signals, data display, with usage notes |
| Real-estate Patterns | `/patterns` | Domain blocks composed from primitives (deals, KPIs, personas, timeline) |

Each component group carries a `[data-usage-note]` caption ("use when… avoid…")
and the Style Guide closes with `DoDont` pairs. A dark/light toggle lives at the
bottom of the sidebar.

## Isolation contract

This package is fully isolated from `prototype/`. All themed tokens live on the
`[data-ds-root]` wrapper, and the theme toggle writes `data-theme` **only**
there — `<html>` is never touched. Nothing in `design-system/` imports from
`prototype/`, and REA-9 modified zero files under `prototype/`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server for the gallery |
| `npm run build` | `tsc --noEmit` typecheck + production Vite build |
| `npm run preview` | Serve the production build (port 4173) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (includes the no-inline-styles guard) |
| `npm test` | Vitest — token resolution, isolation, reduced-motion, **spacing-scale regression guard** |

## Architecture

- **`src/tokens.ts`** — the single source of truth for the token catalog
  (`as const`, framework-free). `src/styles/ds-tokens.css` mirrors it under
  `[data-ds-root]`.
- **Tailwind v4, CSS-first.** `ds-tokens.css` declares `--spacing` in a real
  `@theme` block so the numeric spacing scale (`p-6` → 1.5rem) generates, and a
  separate `@theme inline` block bridges the shadcn color/radius/font vars to
  the runtime DS tokens that flip per theme.
- **Isolation contract.** All themed tokens live on `[data-ds-root]`, never on
  the global `:root`. The theme toggle writes `data-theme` only on that wrapper.
- **shadcn primitives** in `src/ui/` (button, card, separator, tabs), themed via
  the variable bridge. `components.json` aliases point into this package.

## Styling rules (enforced)

- **No inline styles.** ESLint's `no-restricted-syntax` forbids the JSX `style`
  attribute. The only sanctioned exception is binding a *dynamic runtime value*
  to a CSS custom property (e.g. a swatch painting an arbitrary token color);
  opt out per-line with
  `// eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge`.
- **No hand-rolled primitives** — compose shadcn/Radix + tokens.
- **Dogfood:** the gallery is built only from the system's own primitives +
  utilities. If it needs inline padding to look right, the spacing scale is
  broken — fix the system, don't inline.

## Browser regression check (spacing scale + computed layout)

`npm test` includes `spacing-scale.test.ts`, which compiles the real Tailwind v4
pipeline and asserts `--spacing` is emitted and `p-6` = `calc(var(--spacing) *
6)`. For true rendered-layout assertions (jsdom can't evaluate compiled CSS), run
the Playwright e2e suite — the gallery dev server starts automatically:

```bash
npm run test:e2e
```

This runs `e2e/card-box-model.spec.ts` (computed padding/gap on rendered
components) and `e2e/computed-style-primitives.spec.ts` (elevated-surface shadow,
toned-Badge foreground color) against an auto-started gallery on port 5199. No
manual build or `DS_GALLERY_URL` env var is needed.
