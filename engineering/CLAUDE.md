# Engineering

Implementation plans, RFCs, bug investigations. Owned by `architect` (RFCs/design) and `frontend-engineer` (plans/implementation).

## Folder structure

```
engineering/
├── plans/                   # implementation plans (code-ready steps)
├── rfcs/                    # technical design documents
└── bug-investigations/      # dated investigations with root-cause analysis
```

## Naming conventions

| Artifact | Filename pattern | Example |
|---|---|---|
| Plan | `plans/{product-area}/{feature-name}.md` | `plans/deal-room/document-vault.md` |
| RFC | `rfcs/{product-area}/{feature-name}-rfc.md` | `rfcs/deal-room/document-vault-rfc.md` |
| Bug investigation | `bug-investigations/{product-area}/bug-{MM-DD-YYYY}-{slug}/investigation-plan.md` | `bug-investigations/deal-room/bug-08-12-2026-vault-stuck/investigation-plan.md` |

## Skills used here

- [`engineering-plan`](../.claude/skills/engineering-plan/SKILL.md) — plan format
- [`bug-investigation`](../.claude/skills/bug-investigation/SKILL.md) — investigation format
- [`verify-ui`](../.claude/skills/verify-ui/SKILL.md) — Playwright-driven verification

## Cross-refs

- Each plan/RFC has a frontmatter header linking the PRD it implements.
- Update [`../feature-index.yaml`](../feature-index.yaml) when a new feature gets its first artifact.

## TypeScript conventions (move to `prototype/CLAUDE.md` when prototype is scaffolded)

Ported from cursor-team-kit's deleted `.mdc` rule files. Apply when writing TypeScript in the React prototype:

- **No inline imports.** Always place imports at the top of the module. Avoid inline imports in function bodies, type annotations, or interface fields unless there is a strict circular-dependency reason and it is documented.
- **Exhaustive switch handling.** In switch statements over discriminated unions or enums, use a `never` check in the default case so newly added variants cause compile-time failures until handled.

When `prototype/` is scaffolded, lift these into `prototype/CLAUDE.md` (or fold them into the prototype's ESLint config) and remove this section.
