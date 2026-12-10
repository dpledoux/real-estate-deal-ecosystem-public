# Dark-window local CI gate — operations

**Date:** 2026-06-14
**Plan:** [`plans/2026-06-13-fly-without-github-ci.html`](../plans/2026-06-13-fly-without-github-ci.html) (P1)
**Status:** LIVE — flipped to fly-without-CI on 2026-06-14. The 5 Actions checks were dropped
from the "Claude" ruleset, #148 turned CI dark for `factory/*`, and `local-gate` is now the **sole**
required check on `main`. The daemon gates **every** open PR to `main` (factory + human/infra), so no
PR can stall un-gated. Staged rollout (all steps complete) below.

## Why

GitHub Actions is at the monthly cap with a $0 overage limit, so CI **halts** at the cap and
the factory's auto-merge would stall. This moves the authoritative merge gate from GitHub CI
into a **warm local loop** in WSL/Ubuntu-24.04 — reproducing the exact `ci.yml` matrix in a
clean room, at **zero Actions minutes**. (See the plan for the full mission rationale and the
no-mistakes A/B that selected the native runner.)

## How it works

```
factory goal-session ──pushes factory/* + `gh pr merge --auto`──▶ GitHub PR (waits on required check)
                                                                          │
WSL/Ubuntu-24.04 (systemd)                                                │  required check = `local-gate`
  gate-daemon.sh  ──polls open PRs to main (gh PAT)──▶ for each un-gated head:
     1. post `local-gate` = pending
     2. git fetch the head sha (PAT, Contents:read)
     3. gate-run.sh <sha>  ── clean-room `git worktree --detach` ▶ exact ci.yml matrix
            verify (DS+prototype typecheck/lint/test) → safety → e2e (both, real Chromium)
     4. post `local-gate` = success | failure (Statuses:write)
                                                                          ▼
                                          green `local-gate` ⇒ GitHub auto-merge fires (0 Actions min)
```

- **Clean-room** is structural: `git worktree add --detach <sha>` materializes only committed
  content, so a dirty/untracked "works-on-my-machine" file in the builder's worktree is invisible
  to the gate (the property GitHub CI gave us; proven in P0.5).
- **Trusted runner**: the daemon runs the **main** copy of `gate-run.sh` (`~/gate/gate-run.sh`),
  never the PR's copy — a malicious PR cannot supply its own gate logic.
- **No heartbeat/harness change**: the goal-session already enables `gh pr merge --auto`; we only
  repoint the required check from the Actions jobs to `local-gate`, which the daemon posts.
- **Independent of the S4U heartbeat**: the gate is a WSL systemd service, not invoked from the
  session-0 scheduled task — so it sidesteps the S4U→WSL2 limitation entirely.

## Safe failure mode

While WSL is down (e.g. logged off, or the keep-alive not yet registered), factory PRs simply
**wait** for their `local-gate` status. Nothing merges un-gated. `GateWslKeepAlive` (logon task)
*holds* WSL up for the whole login session so gating runs continuously — a one-shot boot is **not**
enough, because WSL2 tears its VM down ~8s after the last session detaches (killing systemd and the
daemon). See [Rollout](#rollout--strict-order-avoid-the-stall-trap) step 6.

## Files

| File | Role |
|---|---|
| `.claude/scripts/gate-run.sh` | clean-room matrix runner: `gate-run.sh <ref> [repo]` → exit 0 green / non-zero red |
| `.claude/scripts/gate-daemon.sh` | WSL poll loop: gates un-gated heads of **all open PRs to `main`** (base=main filter, `GATE_BASE_BRANCH`), posts `local-gate`. `--once` / `--gate-sha <n> <sha>` for ops |
| `.claude/scripts/gate-daemon.service` | systemd unit (runs as `donovan`, starts at WSL boot) |
| `.claude/scripts/install-gate-daemon.sh` | WSL installer (copies scripts, installs+enables the service) |
| `.claude/scripts/register-gate-wsl-boot.ps1` | Windows logon task that *holds* WSL up (keep-alive `sleep infinity`); registers `GateWslKeepAlive`. One-time **elevated** run |

PAT (`.factory.env.local` `GH_TOKEN`) needs: **Pull requests:read · Contents:read · Commit statuses:read+write**.

## Rollout — STRICT ORDER (avoid the stall trap)

> **All steps complete as of 2026-06-14** — the gate is live (see Status). Step 5 (the flip) and the
> daemon broadening (gate **all** PRs to `main`, not just `factory/*`) closed the last footgun: with the
> Actions checks dropped, `local-gate` is the only required check, so the daemon MUST cover every PR to
> `main` or an un-covered PR would stall. Kept below as the audit trail of the order that was followed.

1. **Merge this branch** (`wire-local-gate`). Additive only; CI still required; factory unaffected.
2. In WSL: `bash ~/rede/.claude/scripts/install-gate-daemon.sh` → daemon live, posting `local-gate`
   on factory PRs. Verify on a real factory PR that a `local-gate` status appears and goes green.
3. **PAT** already carries Contents:read + Commit statuses:read+write (done 2026-06-14).
4. **Relax the `main` ruleset**: add `local-gate` as a required status check. (Keep the 5 Actions
   checks too at first — belt-and-suspenders.) **Do NOT add `local-gate` as required before step 2
   is live and proven**, or every PR self-locks waiting for a status nothing posts.
5. **Turn CI dark for factory/***: merge the `ci.yml` change (held) that excludes `factory/*` from
   the `pull_request` trigger, AND drop the 5 Actions checks from the ruleset's required set.
   **Never do step 5 before step 4** (CI off while Actions checks still required ⇒ factory stall).
6. **Register the keep-alive** (one-time, **elevated**): run `register-gate-wsl-boot.ps1` in an
   admin PowerShell (registers `GateWslKeepAlive`), then `Start-ScheduledTask -TaskName GateWslKeepAlive`.
   **Required for unattended gating, not optional** — without it WSL idle-tears-down and the daemon
   stops polling whenever the box is idle (the daemon is enabled and auto-starts on WSL boot, but
   only the keep-alive keeps WSL *up*). Verify with `wsl.exe --list --running`.

## When CI returns

Re-add the Actions checks (or a `ci-success` aggregator) to the ruleset; the local gate can stay
as a fast pre-merge proof or be disabled (`sudo systemctl disable --now gate-daemon`). no-mistakes
remains a tracked future *agentic* quality layer (per the plan's A/B), not the CI replacement.
