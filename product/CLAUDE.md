# Product

All product artifacts — PRDs, strategy, customers, competitive research. Owned by the `product-manager` agent.

## Folder structure

```
product/
├── PRDs/                    # one .md per feature, in product-area subfolders
├── strategy/                # quarterly/yearly strategy docs
├── customers/
│   └── personas/            # synthetic personas for the prototype
└── competitive-research/    # HTML comparisons live here
```

## Naming conventions

| Artifact | Filename pattern | Example |
|---|---|---|
| PRD | `{product-area}/{feature-name}-prd.md` | `deal-room/document-vault-prd.md` |
| Strategy | `strategy/{YYYY-QN}-{topic}.md` | `strategy/2026-Q3-broker-experience.md` |
| Persona | `customers/personas/{persona-name}.md` | `customers/personas/investor.md` |
| Competitive | `competitive-research/{topic}.{md,html}` | `competitive-research/dealroom-comparison.html` |

## Skills used here

- [`prd-writer`](../.claude/skills/prd-writer/SKILL.md) — PRD structure for multi-persona scope
- [`customer-call-summary`](../.claude/skills/customer-call-summary/SKILL.md) — call processing format
- [`persona-empathy`](../.claude/skills/persona-empathy/SKILL.md) — switching between investor/broker/lender/attorney/title lenses

## Cross-refs

- After writing a PRD, add the entry to [`../feature-index.yaml`](../feature-index.yaml).
- Engineering plans live in [`../engineering/plans/`](../engineering/plans/).
