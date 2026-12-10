# How to run the factory / kick off discovery

**Audience:** an operator who wants to get a feature built (or a problem explored) through this repo's autonomous software factory.
**Diátaxis type:** How-to (goal-oriented). For *why the factory is shaped this way* read [`../../CLAUDE.md`](../../CLAUDE.md) → "The Factory"; for the agent's view of the same facts see [`../../llms.txt`](../../llms.txt).

> **One human gate.** The factory has exactly one human approval point — the plan/epic story list. After you approve it, the background scheduler builds, tests, validates, opens the PR, waits for CI, and **auto-merges** with no human PR gate. You steer the plan; the agents execute; you validate the result.

## Decide which door you need

| You have… | Use | What happens |
|---|---|---|
| A clear feature/goal, ready to build | `/factory plan "<goal>"` | Creates the Linear epic + stories; you approve the story list; the heartbeat builds each one. |
| A goal but you'll walk away | drop a Markdown file in [`.claude/factory-inbox/`](../../.claude/factory-inbox/) | The heartbeat ingests it (~5 min), routes by `type:` (plan / goal / research), holds a ~10-min veto window with a Telegram summary, then builds. |
| A fuzzy problem ("users keep asking for…", "should we build…") | start talking — the **product-discovery** brain auto-activates | Drives discovery interactively, then emits a factory-ready backlog you approve. |
| A reproducible bug | the `bug-investigation` skill → factory **express** lane | The report already carries story + research, so it skips straight to build/verify. |

## Kick off a feature (the main path)

1. Run `/factory plan "<goal>"`. The orchestrator decomposes the goal into testable user stories with acceptance criteria.
2. **Review the story list** — this is your gate. Approve, or send edits.
3. Walk away. The background `factory-heartbeat` launches up to **3** detached per-issue sessions, each in its own out-of-repo worktree (`C:\AI Projects\factory-worktrees\<issue-id>`), and drives that issue to merged.
4. Each issue runs the pipeline: `Backlog → spec → build (backend → frontend) → verify → validate → PR → CI → auto-merge → Done`. Validator Criticals loop back to the named builder (cap 3 cycles → `Blocked`).

## Kick off discovery instead of a build

If you're still figuring out **what** to build, don't write a story yet — just describe the problem. The product-discovery brain runs the discovery loop (opportunity → assumptions → experiments) with checkpoints, and converges on a backlog it routes through `/factory plan`. A small, already-scoped add ("add a toggle to X") skips discovery and goes straight to stories.

## Watch it without stepping on it

- **Linear is the source of truth** for every issue's state — read it there, not from logs.
- The interactive `/factory run` **reports the board**; it does **not** build. Building happens only in the background heartbeat.
- **Stay on `main`** in your local checkout. The factory never checks out a `factory/*` branch here; if you find yourself on one, return to `main`.
- A frozen heartbeat log + a Task Scheduler "already running" is usually a *healthy long run*, not a failure — check the worktree commits before intervening.

## Where the knobs are

- **Effort** is set once per goal-session at launch (`effort-<level>` Linear label, default `high`), inherited tree-wide; it can't be set per-builder.
- **Model** is per-agent (frontmatter): builders/spec-writer/validator = opus, codebase-researcher = sonnet.
- Wiring lives in [`.claude/factory.config.json`](../../.claude/factory.config.json) (Linear IDs, roots, telegram) and [`.claude/project-profile.yaml`](../../.claude/project-profile.yaml) (personas, packages, the design-system gate).

## What you don't have to do

- You don't merge PRs — CI-green PRs auto-merge.
- You don't tear down worktrees — the heartbeat reaps merged ones (Linear-Done-gated).
- You don't keep state in your head — it's all in Linear, so a crash or token limit is recoverable.
