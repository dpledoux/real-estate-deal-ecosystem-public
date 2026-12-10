# Git hooks — local CI-mirror gate

`pre-push` runs the fast, robust deterministic checks — **typecheck + lint for both
workspace packages** (`design-system`, `prototype`) — before a branch reaches
`origin`, so the gates CI enforces don't first fail *in* CI.

**Why not tests by default?** The local unit-test env is fragile (needs a fresh
install + a freshly built `design-system` `lib-dist`; jsdom / duplicate-React
resolution issues produce false failures). A test-in-gate would false-block
pushes and train everyone to `--no-verify`. CI runs the full test + e2e suites on
a clean env and the PR can't merge red, so tests are still enforced — just at CI.
Run them in the gate too with:

```sh
PREPUSH_TEST=1 git push
```

## Install

It installs itself. The root `prepare` script runs `scripts/install-hooks.mjs`
on every `npm install`, so a normal install wires the hook up automatically.
To (re)install explicitly:

```sh
npm run setup:hooks
```

This writes a thin shim into your local `.git/hooks/pre-push` that runs the
committed `.githooks/pre-push`. It only touches `pre-push` — other hooks
(e.g. graphify's `post-checkout` / `post-commit`) are left untouched. The
installer is fail-soft: if git isn't available it warns and does nothing, so it
never breaks an install.

## Behavior

- **`factory/*` branches pass through** — the factory already gates pre-PR + CI,
  and linked worktrees share this repo's `.git/hooks`.
- **Lint runs in check mode** (exactly like CI's `eslint .`). It does *not*
  auto-`--fix` the working tree: a push hook must not mutate files outside the
  commits being pushed, and a repo-wide `--fix` (or any background process
  touching the tree mid-run) would otherwise false-block a push CI would pass.
  On failure the gate points you at `npm --prefix <pkg> run lint -- --fix`.
- **Blocks the push** on any typecheck/lint (or opted-in test) failure, printing
  the failing command's output.

## Bypass (emergencies only)

```sh
git push --no-verify
```
