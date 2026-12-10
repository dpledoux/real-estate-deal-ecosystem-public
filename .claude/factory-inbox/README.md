# Factory Inbox — drop intent, walk away

This folder is a **deposit slot**, not a queue. Drop one Markdown file here and leave.
The always-on heartbeat (`.claude/scripts/factory-heartbeat.ps1`) ingests each drop on
its next wake (~5 min), materializes it as **Linear** work (the real queue), and notifies
you over Telegram. Linear — not this folder — is the source of truth for status/removal.

```
.claude/factory-inbox/
  README.md            ← this contract (tracked)
  TEMPLATE.plan.md     ← copy → edit → drop (tracked)
  TEMPLATE.goal.md     ← (tracked)
  TEMPLATE.research.md ← (tracked)
  <your-drop>.md       ← what you drop (gitignored, transient)
  ingesting/           ← claimed, in-flight (gitignored)
  processed/<ts>-name  ← done — your "what's been fed" log (gitignored)
  failed/<name>        ← + <name>.error note (gitignored)
  .outbox/             ← pending Telegram summaries, drained by the heartbeat (gitignored)
```

## How a drop is processed

1. The heartbeat sees a new `*.md` at the inbox root and **moves it to `ingesting/`**
   (the move is the claim — a second wake can't double-pick it).
2. It launches one detached, **Z1-vetted** `claude -p "/factory-ingest <file>"` session.
3. That session validates the frontmatter, routes by `type:`, and **creates Linear issues**
   (it never builds code — only the heartbeat's goal-sessions build, later).
4. On success the file moves to `processed/<timestamp>-name`; on any failure it moves to
   `failed/` with a `.error` note. **A file is never silently dropped.**
5. A Telegram summary fires immediately (epic + story list + link). Ingested issues are
   held on a short **veto window** (`blocked` label + ~10-min timer) so you can cancel or
   edit before anything builds; the heartbeat auto-releases them when the timer elapses.

## The three modes (`type:` selects the lane)

| `type:` | You drop | Research | Deliverable | Pipeline |
|---|---|---|---|---|
| `plan` | a plan we built live, with a `## Stories` manifest | already done (live) | merged code | express: spec → build → verify → validate → PR |
| `goal` | a one-line goal | the factory does it | merged code | full: research → story → spec → build → … |
| `research` | a question / brief | **is** the work | a sourced `research/*.md` doc | research: deep-research → review → doc PR |

If `type:` is absent it is **inferred** from shape (a `## Stories` block ⇒ plan;
a `Questions:` block ⇒ research; otherwise goal).

### `type: plan` — the workhorse (most deterministic)

A plan we made together already contains the research **and** the decomposition, so
ingestion is transcription, not judgment. End the plan with a `## Stories` manifest
(the `plan-html` "Generate summary" button emits exactly this shape). One block per story:

```
## Stories
### S1 — <story one-liner>   [express] [routine|check-it-twice]
- target package: prototype | design-system
- acceptance:
  - <criterion>
  - <criterion>
- depends on: (none) | S0, S2
```

If a `plan` drop arrives **without** a manifest, ingestion LLM-decomposes it anyway and
flags **"⚠️ inferred decomposition"** in the Telegram summary so you know to look harder.

### `type: goal` — thin input, the factory earns its research step

A dropped sentence runs the full pipeline (decompose with codebase-researcher +
story-writer, or a single full-pipeline issue for an obviously single-scope goal).
Session-less is available per-drop — the veto hold covers the no-gate risk either way.

### `type: research` — the deliverable is a doc, not code

A question/brief becomes a research-lane issue. A goal-session later runs `deep-research`
in its own worktree and PRs a sourced `research/<date>-<slug>.md`. "Done" = doc merged.

## Notes

- **Idempotent.** Reprocessing a reclaimed file won't duplicate issues — ingestion tags
  the epic with `inbox-source: <filename>` and reconciles against it before creating.
- **One source of truth.** This folder deposits into Linear; it never tracks status itself.
- See `.claude/skills/factory-inbox/SKILL.md` for the full ingestion contract, and
  `plans/2026-06-02-factory-inbox-ingestion.html` for the design.
