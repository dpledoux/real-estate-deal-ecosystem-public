#!/usr/bin/env bash
# Dark-window LOCAL GATE daemon (WSL-side).
#
# Replaces GitHub Actions CI as the merge gate for PRs to main during the Actions
# "dark window". Polls GitHub for open PRs targeting the base branch (main) -- factory
# AND human/infra PRs -- and, for each un-gated head, runs the clean-room CI matrix
# (gate-run.sh) and posts a `local-gate` commit status. Gating EVERY PR to main is
# required: with the Actions checks dropped, `local-gate` is the SOLE required check,
# so any PR the daemon does not gate has no gate at all -- it would stall forever.
# The factory goal-session's existing `gh pr merge --auto` fires when the required
# `local-gate` status goes green -- so GitHub only ever sees validated commits, at
# zero Actions minutes. (talk: "validate in the warm loop; GitHub sees only green".)
#
# Runs as a systemd service INSIDE WSL/Ubuntu-24.04, where node/playwright/git/gh all
# run natively -- so it is independent of the Windows S4U heartbeat (no session-0 ->
# WSL dependency). Safe failure mode: while WSL is down, PRs to main simply WAIT for
# their local-gate status; nothing merges un-gated.
#
# Token: read case-insensitively from .factory.env.local (GH_TOKEN, canonical). The
# PAT needs: Pull requests:read, Contents:read, Commit statuses:read+write.
set -uo pipefail

SLUG="${GATE_SLUG:-dpledoux/real-estate-deal-ecosystem}"
ENVF="${GATE_ENVF:-/mnt/c/AI Projects/real-estate-deal-ecosystem/.claude/.factory.env.local}"
REDE="${GATE_REDE:-$HOME/rede}"
GATE="${GATE_RUN:-$HOME/gate/gate-run.sh}"            # trusted runner (main version, NOT the PR's)
STATEDIR="${GATE_STATE:-$HOME/.local/state/local-gate}"
LOG="$STATEDIR/gate-daemon.log"
POLL="${GATE_POLL_SECONDS:-60}"
CTX="local-gate"
API="https://api.github.com"
BASE_BRANCH="${GATE_BASE_BRANCH:-main}"        # gate EVERY open PR to this base (factory + human/infra)

mkdir -p "$STATEDIR"
log(){ echo "$(date -u +%FT%TZ)  $*" >> "$LOG"; }

load_token(){ grep -ioE 'GH_?TOKEN[[:space:]]*=[[:space:]]*[A-Za-z0-9_]+' "$ENVF" 2>/dev/null | head -1 | sed -E 's/.*=[[:space:]]*//'; }

api_get(){ curl -fsS -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" "$API/$1"; }

post_status(){ # sha state description
  curl -fsS -o /dev/null -X POST \
    -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
    "$API/repos/$SLUG/statuses/$1" \
    -d "{\"state\":\"$2\",\"context\":\"$CTX\",\"description\":\"$3\"}" \
    || log "WARN post_status $1 $2 failed"
}

final_status_exists(){ # sha -> 0 if a success/failure local-gate status already posted for this sha
  api_get "repos/$SLUG/commits/$1/status" 2>/dev/null \
    | jq -e --arg c "$CTX" 'any(.statuses[]; .context==$c and (.state=="success" or .state=="failure"))' >/dev/null 2>&1
}

gate_pr(){ # number headref sha
  local num="$1" ref="$2" sha="$3"
  log "GATE start PR#$num $ref ${sha:0:8}"
  post_status "$sha" pending "local clean-room gate running"
  # add/refresh an authed remote and fetch ONLY this head into the gate repo's object store
  git -C "$REDE" remote get-url gh >/dev/null 2>&1 \
    && git -C "$REDE" remote set-url gh "https://x-access-token:$TOKEN@github.com/$SLUG.git" \
    || git -C "$REDE" remote add gh "https://x-access-token:$TOKEN@github.com/$SLUG.git"
  if ! git -C "$REDE" fetch -q gh "$sha" 2>>"$LOG"; then
    log "GATE fetch FAILED PR#$num ${sha:0:8}"
    post_status "$sha" error "gate could not fetch PR head"
    return
  fi
  # Run the TRUSTED runner (main version) against the PR's committed tree. A malicious PR
  # cannot supply its own gate logic: $GATE is the installed main copy, not from $sha.
  local rc=0
  GATE_LOG="$STATEDIR/gate-${num}-${sha:0:8}.log" bash "$GATE" "$sha" "$REDE" >>"$LOG" 2>&1 || rc=$?
  if [ "$rc" -eq 0 ]; then
    log "GATE GREEN PR#$num ${sha:0:8}"
    post_status "$sha" success "clean-room CI matrix passed (local gate)"
  else
    log "GATE RED PR#$num ${sha:0:8} rc=$rc"
    post_status "$sha" failure "clean-room CI matrix failed (rc=$rc) -- see $STATEDIR"
  fi
}

sweep(){
  TOKEN="$(load_token)"
  if [ -z "${TOKEN:-}" ]; then log "WARN no GH_TOKEN in $ENVF"; return; fi
  local prs
  prs="$(api_get "repos/$SLUG/pulls?state=open&per_page=100" 2>/dev/null \
        | jq -c --arg b "$BASE_BRANCH" '.[] | select(.base.ref==$b) | {n:.number,ref:.head.ref,sha:.head.sha}' 2>/dev/null)" || return
  [ -z "$prs" ] && return
  while IFS= read -r row; do
    [ -z "$row" ] && continue
    local n ref sha
    n="$(jq -r .n <<<"$row")"; ref="$(jq -r .ref <<<"$row")"; sha="$(jq -r .sha <<<"$row")"
    final_status_exists "$sha" && continue        # idempotent: skip an already-decided head
    gate_pr "$n" "$ref" "$sha"
  done <<< "$prs"
}

if [ "${1:-}" = "--gate-sha" ]; then  # operator/debug: gate one explicit sha (no PR needed)
  TOKEN="$(load_token)"; [ -z "${TOKEN:-}" ] && { echo "no GH_TOKEN"; exit 1; }
  gate_pr "${2:-0}" "manual" "${3:?usage: --gate-sha <num> <sha>}"; exit 0
fi
if [ "${1:-}" = "--once" ]; then log "sweep --once"; sweep; exit 0; fi

log "daemon up (poll=${POLL}s slug=$SLUG base=$BASE_BRANCH gate=$GATE)"
while true; do
  sweep || log "WARN sweep error"
  sleep "$POLL"
done
