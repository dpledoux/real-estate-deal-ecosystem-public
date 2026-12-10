#!/usr/bin/env bash
# Dark-window LOCAL GATE runner -- clean-room reproduction of the GitHub CI matrix.
#
# Usage: gate-run.sh <ref> [<source-repo>]
#   <ref>          commit-ish to validate (must already be reachable in <source-repo>)
#   <source-repo>  repo whose object store holds <ref> (default: $HOME/rede)
#
# Materializes ONLY committed content via `git worktree add --detach` (the clean-room
# property: a dirty/untracked "works-on-my-machine" file in the builder's tree is invisible
# here), then runs the exact jobs the GitHub `.github/workflows/ci.yml` runs:
#   verify (design-system + prototype: typecheck/lint/test) -> safety -> e2e (both, real Chromium).
# Fail-fast: stops at the first red stage (so a bad ref is rejected in seconds).
# Exit 0 = GREEN (safe to merge). Non-zero = RED (block the merge).
#
# Proven 2026-06-14 (P0.5/P1): RED ref (committed TS2322) -> exit 2 at verify; GREEN main ->
# exit 0 (385+898 verify, 40+275 e2e in real Chromium, safety), at zero GitHub Actions minutes.
set -uo pipefail

REF="${1:?usage: gate-run.sh <ref> [source-repo]}"
SRC="${2:-$HOME/rede}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
WT="$(mktemp -d "/tmp/gate-wt-${STAMP}-XXXX")"
LOG="${GATE_LOG:-/tmp/gate-${STAMP}.log}"

cleanup(){ git -C "$SRC" worktree remove --force "$WT" >/dev/null 2>&1 || rm -rf "$WT"; }
trap cleanup EXIT

(
  set -e
  echo "===== LOCAL GATE  ref=$REF  src=$SRC  $STAMP ====="
  git -C "$SRC" worktree prune 2>/dev/null || true
  git -C "$SRC" worktree add -q --detach "$WT" "$REF"
  echo "HEAD: $(git -C "$WT" log --oneline -1)"
  cd "$WT"
  echo "--- [1/6] npm install (prepare rebuilds @rede/design-system) ---"
  npm install --no-audit --no-fund
  # The clean-room npm-installs fresh each run, so a newer @playwright/test can resolve than the
  # cached browser supports -> e2e fails with "Executable doesn't exist ... chromium_headless_shell".
  # Install the browser that MATCHES the just-resolved Playwright (idempotent: a no-op once cached),
  # so the gate self-heals across Playwright version bumps instead of going red for every PR.
  echo "--- [1b/6] playwright browser (match the just-resolved @playwright/test) ---"
  ( cd design-system && npx playwright install chromium ) && ( cd prototype && npx playwright install chromium )
  echo "--- [2/6] design-system: typecheck + lint + test ---"
  ( cd design-system && npm run typecheck && npm run lint && npm test )
  echo "--- [3/6] prototype: typecheck + lint + test ---"
  ( cd prototype && npm run typecheck && npm run lint && npm test )
  echo "--- [4/6] safety: selfconfig-lock ---"
  node .claude/safety/check-selfconfig-lock.js
  echo "--- [5/6] design-system e2e (DS conformance) ---"
  ( cd design-system && npm run test:e2e )
  echo "--- [6/6] prototype e2e (qa) ---"
  ( cd prototype && CI=true npm run test:e2e )
  echo "===== GATE: GREEN ====="
) >"$LOG" 2>&1
rc=$?

cleanup; trap - EXIT
if [ "$rc" -eq 0 ] && grep -q "GATE: GREEN" "$LOG"; then
  echo "GREEN  $REF  (log: $LOG)"
  exit 0
else
  echo "RED    $REF  rc=$rc  (log: $LOG)"
  echo "       last stage:"; grep -E "^--- \[" "$LOG" | tail -1
  exit "${rc:-1}"
fi
