# Factory board liveness — "which agent, and is it actually being worked?"

**Date:** 2026-06-04
**Status:** Design approved (brainstorming), ready to build directly on `main`
**Layer:** harness (heartbeat + feature-factory skill) + project (factory.config.json + Linear labels)

## Problem

The Linear board shows only an issue's **state** column. `In Progress` flips on at a
goal-session's pickup (step 1) and stays on through spec → build → verify → validate. So a
card sitting in `In Progress` for 10 minutes is ambiguous — the board cannot tell you:

1. **Which agent** is currently working it (spec-writer? backend-builder? validator?).
2. **Whether a process is alive** working it *right now*, vs. crashed/reaped, vs. paused on a
   Telegram approval, vs. between heartbeats waiting for a free slot.

That liveness data exists, but only on local disk — `factory-inflight/<id>.lock` (pid +
launch ts), `factory-billing.jsonl`, and the heartbeat log — never on the card the user
actually watches. The ledger checkboxes in the description only flip *after* a step finishes,
so a card mid-`backend` looks identical to a stalled one.

## Design

Keep everything **on the Linear card** (the user values the board) and reuse the two points
the factory already writes. Add one Linear **label group** and ~10 lines of reconcile logic.

### One single-select label group: "⚙ Factory Activity"

An issue is only ever doing one thing, so all activity states are mutually exclusive members
of one group. Setting a new value drops the old one.

| Member | Meaning | Set by |
|---|---|---|
| `spec-writer` | spec step running | goal-session |
| `backend-builder` | backend step running | goal-session |
| `frontend-builder` | frontend step running | goal-session |
| `test-verifier` | verify step running | goal-session |
| `implementation-validator` | validate / research-review running | goal-session |
| `researcher` | research-lane research step running | goal-session |
| `orchestrator` | pr / merged steps (no subagent) | goal-session |
| `⚠ stalled` | In Progress, **no live pid** this wake, not paused | heartbeat |
| `⏸ paused` | in the Telegram-pending set | heartbeat |

> **Robust mutation, group or not.** Each writer computes the full `labelIds` set =
> (issue's current labels − every Activity-group member) + (the one desired member). This is
> correct whether or not Linear's API strictly enforces single-select on the group; the group
> is for visual tidiness on the board.

### Ownership

**Goal-session (feature-factory SKILL.md)** — at the *start* of each per-issue step, before
dispatching the agent: set the Activity label to that step's agent AND write a
`▶ active: <agent> · turn N · stamped HH:MM` line at the top of the Factory Status block. At
the `merged` step, clear the Activity label. Real-time, since the session is already mutating
Linear that turn. Crash caveat: a session that dies mid-step leaves a stale agent label — the
heartbeat fixes that.

**Heartbeat (factory-heartbeat.ps1)** — a reconcile pass next to the lock enumeration it
already does each wake. For every factory issue (the eligibility query already returns
`state{type}` + `labels`):

- `state.type != "started"` (not In Progress) → clear all Activity members.
- In Progress + in paused(Telegram) set → set `⏸ paused`.
- In Progress + a live lock exists → if current Activity is `stalled`/`paused`, clear it;
  otherwise leave the agent label the goal-session set (do **not** stomp it).
- In Progress + no live lock + not paused → set `⚠ stalled`.

Mutate only when the desired set differs from current (no-op churn avoidance). Fail-safe: a
bad label state never blocks goal launches (wrap in try/catch like the other inbox passes).

### Reading the board after this

| Card shows | Meaning |
|---|---|
| `In Progress` + `🟢 <agent>` | being worked, by that agent, right now |
| `In Progress` + `⚠ stalled` | no live process this wake; heartbeat relaunches next wake. **Persists across 2–3 wakes = genuinely wedged.** |
| `In Progress` + `⏸ paused` | waiting on your Telegram approval — not stuck |

The "stuck for 10 min" case now self-classifies. Because the heartbeat *relaunches* dead
sessions every wake, a `⚠ stalled` that clears by next wake was a normal restart; one that
stays stalled across multiple wakes is a real wedge — now visible without opening anything.

## Build footprint

1. Create the label group + 9 members in the Linear team; capture IDs.
2. `factory.config.json` — add an `activity` label-id map under `linear.labels`.
3. `factory-heartbeat.ps1` — one `Reconcile-Activity` pass (~10–15 lines) using the existing
   eligibility query result + live-lock map + paused set.
4. `feature-factory/SKILL.md` — per-step "set Activity label at step start" + the `▶ active:`
   ledger line; clear at `merged`.
5. Deploy: `install-harness.ps1` (the heartbeat + SKILL.md live in `claude-harness`; ~/.claude
   is a stale copy until redeployed).

## Out of scope (YAGNI)

- No separate dashboard / web page / status line — the board is the single surface.
- No positive `live`-on-the-face beyond the agent label itself.
- No per-second freshness; one-heartbeat (~5 min) staleness is acceptable for liveness.
