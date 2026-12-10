# Design

Design system, mockups, component library. Owned by the `designer` agent.

## Folder structure

```
design/
├── design-system.html       # the living design system (refero-anchored)
├── mockups/                 # feature mockups (HTML preferred; PNG screenshots OK)
└── component-library/       # per-component specs (props, variants, states, a11y)
```

## Naming conventions

| Artifact | Filename pattern | Example |
|---|---|---|
| Mockup | `mockups/{product-area}/{feature-name}.html` | `mockups/deal-room/document-vault.html` |
| Component spec | `component-library/{ComponentName}.md` | `component-library/DealCard.md` |

## The living design system

`design/design-system.html` is the source of truth for tokens, type, spacing, and core components. Update it when the design language evolves. Reference it (or pull from it) at the start of any UI work — pass the file to Claude as design context instead of re-describing the system in prose.

## Skills used here

- [`design-system-html`](../.claude/skills/design-system-html/SKILL.md) — maintain the living design system
- [`component-design`](../.claude/skills/component-design/SKILL.md) — per-component specs

## Cross-refs

- Components get pulled into `prototype/src/components/ui/` via the shadcn MCP, then specialized per design-system tokens.
