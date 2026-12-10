# prototype/src — TypeScript Conventions

Lifted from engineering/CLAUDE.md now that prototype/ is scaffolded.

## TypeScript rules

- **No `any`.** If you reach for `any`, stop — there is a Zod schema missing.
- **No inline imports.** All imports go at the top of the module.
- **Exhaustive switch handling.** In switch statements over discriminated unions or enums, add a `never` check in the default case so newly added variants cause compile-time failures until handled.
- **Types from Zod.** All TypeScript types are `z.infer<typeof Schema>`. No parallel `interface` definitions.

## File layout

```
src/
├── schemas/        # Zod schemas + inferred types (Role, Deal, Document, Task, ...)
├── lib/            # Pure utility functions (projectDeal, selectors, formatters)
├── context/        # React contexts (PersonaContext)
├── components/     # Shared UI components (PersonaSwitcher, StageIndicator, ...)
├── pages/          # Route-level page components (DealPage)
├── features/       # Feature modules (dd/, closing/, capital-raise/, ...)
├── mocks/          # MSW handlers + fixtures
│   ├── browser.ts  # MSW browser worker (dev only)
│   ├── handlers/   # Route handlers per API domain
│   └── fixtures/   # Canonical Bridgewater Flats fixture
├── styles/         # globals.css + tokens.css (design system)
└── router.tsx      # TanStack Router configuration
```

## Design system

Never hardcode color, spacing, radius, or shadow values. Always use CSS custom properties from `styles/tokens.css`:
- Colors: `var(--color-*)` 
- Spacing: `var(--spacing-*)` or `var(--space-*)`
- Radius: `var(--radius)`, `var(--radius-sm)`, `var(--radius-xs)`
- Motion: `var(--duration-*)`, `var(--ease-*)`

## Role-gating

Components never branch on `viewer.role`. Call `projectDeal(deal, viewer)` and render what you receive. The projection is the only enforcement surface.
