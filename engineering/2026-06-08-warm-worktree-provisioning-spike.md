# P0 spike — warm worktree provisioning: measure + validate

**Date:** 2026-06-08
**Plan:** [`plans/2026-06-08-warm-worktree-provisioning.html`](../plans/2026-06-08-warm-worktree-provisioning.html)
**Status:** P0 gate complete → **NO-GO on the junction-seed mechanism.** P1–P4 not built.

## What the spike was gating

The plan adopts treehouse's "don't throw away the warm environment" idea natively: warm-seed each fresh
`factory/REA-N` worktree so it skips the cold `npm install`/DS recompile. P0 was the explicit go/no-go
gate — measure the real cost, and validate the Windows directory-junction seeding mechanism **before**
writing any heartbeat code.

## Measurements (this machine, npm 10.9.2 / Node 22.14, npm global cache already warm)

| Metric | Value | Implication |
|---|---|---|
| Cold `npm install` (fresh worktree, root) | **31s** (535 packages) | Far less than the "minutes" treehouse markets against |
| DS `prepare → build:lib` (vite+tsc) alone | **3s** | NOT the dominant cost (hypothesis was wrong) |
| Root `node_modules` after a clean root install | **119M, single dir** | npm hoists everything to root; no nested package `node_modules` (the nested dirs in the main checkout were artifacts of earlier per-package installs) |
| Junction-seed (root `node_modules` + `lib-dist`) | **~0.2s** | Instant — junctions are metadata ops |
| prototype `typecheck` against a junction-seeded tree | **6s, exit 0 (green)** | The mechanism *functionally* works |

**The big reframe:** npm's global download cache (`~/.npm`, user-level) already persists across worktrees,
so the 31s is mostly resolution + link, not download. The "agents are slow because they re-download deps
every session" problem treehouse targets is *already* largely solved for us by the shared npm cache.

## Mechanism findings (why it's a NO-GO)

1. **The workspace symlink is ABSOLUTE.** `node_modules/@rede/design-system` →
   `/c/AI Projects/.../design-system` (absolute). A junctioned `node_modules` therefore makes a fresh
   worktree consume the **warm store's** design-system, not its own — the tree is *not* self-contained.
   Functionally fine for the DS-unchanged fast path, but it couples every seeded worktree to the warm
   store's path for its whole life.

2. **`git worktree remove --force` DESTROYS the warm store (confirmed, not hypothetical).** The
   heartbeat's exact teardown command (`Prune-MergedWorktrees` → `git -C <main> worktree remove --force`)
   **follows the junction and recursively deletes the target's contents.** Measured: the warm store's
   `node_modules` went **337 → 0 top-level entries** after reaping one junction-seeded worktree. One reap
   wipes the shared store and breaks every other in-flight seeded worktree, forcing a full rebuild. This
   is a data-loss footgun in the *most* safety-sensitive part of the factory.

3. **The safe alternative (copy-seed) is a wash.** `node_modules` is ~119M (root) of many small files;
   a self-contained copy + symlink fix-up costs on the order of the 31s install it would replace, so it
   buys little — and still needs the absolute-symlink fix-up.

4. **No committed lockfile.** `.gitignore:13` deliberately omits `package-lock.json` (cross-platform
   native-binding reason; CI runs `npm install`, not `npm ci`). So the plan's "lockfile-hash gate" can't
   exist as written — gating would have to key on the committed `package.json` manifests, and the warm
   store can silently drift from a branch's fresh resolution (CI re-installs anyway, so correctness holds,
   but it adds fuzz).

5. **The builder has no explicit install step.** `build-with-tests` only specifies the
   `typecheck/lint/test` gate; install happens implicitly/ad-hoc in the worktree. P3 would have had to
   *add* a managed install convention, not just gate an existing one.

## Verdict

**NO-GO on building P1–P4 as planned.** For a ~31s/worktree saving, the junction mechanism introduces a
**confirmed** data-loss footgun in worktree teardown, hard lifecycle coupling (warm store can't be reaped
or rebuilt while any tree references it), and Windows junction-deletion fragility — while the safe
alternative (copy) costs about as much as it saves, and npm's global cache already removes the download
cost that makes the idea attractive in the first place. The juice isn't worth the squeeze, and the
squeeze is dangerous.

This is the spike-first gate doing its job: it **prevented** shipping a low-ROI, genuinely hazardous
change to live factory infrastructure.

## The genuinely safe path (if worktree install time ever becomes a real bottleneck)

**pnpm with its content-addressed global store** is the correct way to get near-instant, *self-contained*
installs across worktrees: packages are hardlinked from an immutable global store, so there's no
per-tree copy, no junction-to-a-mutable-store coupling, and no teardown-follows-junction hazard. It also
fixes the cross-platform lockfile problem that forced `.gitignore`-ing `package-lock.json`. It is a
toolchain migration (the plan scoped it out as "revisit only if junction seeding proves unworkable" —
which it just did). Recommended as the revisit trigger, not as work to do now.

## Recommendation

Accept the status quo (31s cold install, downloads already cache-shared). Do not build the warm-seed
mechanism. Mark the plan **Superseded by this spike**. If/when install time becomes a measured
bottleneck (e.g. the dep tree grows, or concurrency rises), open a separate, scoped **pnpm-migration**
spike rather than resurrecting junction seeding.
