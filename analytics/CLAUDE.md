# Analytics

Metrics, schemas, queries. Seeded for when the product ships — empty for now.

## Folder structure

```
analytics/
├── metrics/                 # metric definitions (one .md per metric)
├── schemas/                 # data table schemas
└── queries/                 # canonical SQL patterns
```

## Naming conventions

| Artifact | Filename pattern | Example |
|---|---|---|
| Metric | `metrics/{product-area}/{metric-name}.md` | `metrics/deal-room/document-completion-rate.md` |
| Schema | `schemas/{product-area}/{table_name}.md` | `schemas/deal-room/deal_documents.md` |
| Query | `queries/{product-area}/{slug}.sql` | `queries/deal-room/active-deals-by-stage.sql` |

## Why the split

Per Hannah's team-os theory: separating metrics, queries, and schemas means a question like "what does our completion-rate metric mean?" doesn't pull all the SQL and schema context — keeping more thinking room.

## When this folder activates

Once the prototype graduates to a product with real data, the `data` persona owns this folder.
