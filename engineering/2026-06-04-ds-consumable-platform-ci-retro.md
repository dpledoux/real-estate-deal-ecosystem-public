# Retro: making the design system consumable (Phase 0) — the CI-loop learnings

**Date:** 2026-06-04
**Type:** Interactive platform work (NOT a factory run — so `factory-retro` does not auto-capture it; this doc + memories are the capture).
**PR:** #38 `platform/ds-consumable-workspace`
**Context:** Before handing the Portfolio Dashboard + theme switcher to the factory (Phase 1), we made `@rede/design-system` genuinely consumable by the prototype (Phase 0). The DS had been a standalone gallery app with drifted shadow copies in the prototype. See [`plans`](../plans/) and memory `project-ds-consumption-platform`.

## Why a human did this, not the factory

The decision to do Phase 0 interactively (and only Phase 1 via the factory) was validated hard by what went wrong: **every failure was environmental/toolchain, not logic** — the exact class an autonomous, acceptance-test-driven agent cannot catch, because the code "works" and the tests "pass" right up until a different OS / Node version / install layout. An autonomous factory run would have looped uselessly on these.

## The failure chain (each caught only because we routed through PR + CI)

1. **`vite-plugin-dts` vs TS 6.** The standard d.ts bundler bundles its own older TypeScript, incompatible with this repo's TS 6 → crashed parsing the tsconfig. Fix: emit types with the repo's own `tsc` + `tsc-alias` (resolves `@/` path aliases in output). *Lesson: prefer the repo's real compiler over a plugin's bundled one.*

2. **Committed build artifact = deferred debt (caught in review by the user, not CI).** First pass committed `lib-dist/`. Correct fix: a real **npm workspace** + a DS `prepare` hook so `lib-dist/` is **generated on install, gitignored, never committed**. *Lesson: "pragmatic interim + follow-up" IS deferred debt; fix the structure now (the missing workspace was also the root cause of the shadow-copy duplication).*

3. **Windows-generated lockfile omits linux native bindings.** CI (linux) failed: `Cannot find module '@rolldown/binding-linux-x64-gnu'` — the npm optional-deps bug (npm/cli#4828). A lockfile generated on Windows pins only Windows' optional native deps. Fix: this repo's CI is **lockfile-optional by design** (`npm install`, not `npm ci`), so gitignore the root lock and let each install resolve platform-correct deps. *Long-term: pnpm handles cross-platform optional deps properly.*

4. **npm workspace hoisting moved a dep out from under hardcoded paths.** Two existing DS regression tests (REA-13 animations, REA-5 spacing) hardcoded `design-system/node_modules/tw-animate-css/dist/tw-animate.css`. A workspace correctly **hoists** shared deps to the **root** `node_modules`, so the path 404'd in CI (it only worked locally via a leftover copy). `tw-animate-css` blocks subpath `require.resolve` (exports), so the fix probes **both** layouts (nested + hoisted) and uses whichever exists. *Lesson: never hardcode `<pkg>/node_modules/...`; it assumes a non-hoisted layout.*

5. **My process mistake: `tail` masked a gate's exit code.** Running `npm run typecheck | tail -2 && npm run lint` makes the `&&` see `tail`'s exit (0), not typecheck's — so a *failing* typecheck looked green and I pushed broken code (the `noUncheckedIndexedAccess` `string | undefined` from `array.find() ?? arr[0]`). *Lesson: never pipe a gate command through `tail`/`head` before `&&`; capture to a file and check `$?` explicitly.*

## Process learnings (durable)

- **Build-system / toolchain / migration changes go through PR + CI, never direct-to-main, and never the autonomous factory.** CI is the only place the cross-OS (Windows dev → linux CI), cross-Node (local 22 → CI 20), fresh-checkout, hoisted-install reality is exercised. Local green is necessary, not sufficient, for this change-class.
- **Local ≠ CI for install-shape bugs.** Stale local `node_modules` (leftover copies) hid hoisting and lockfile problems. When validating install/build orchestration, assume local is "dirty."
- **The retro gap the user flagged:** `factory-retro` only mines `factory-metrics.jsonl` (factory runs). Interactive platform work like this has **no automatic retro capture**. Candidate harness improvement: a lightweight retro hook/log for significant non-factory changes, or fold this change-class into the factory with a human-gated "toolchain" lane.

## Outcome

Workspace + consumable DS library landed via PR #38 after the CI loop above. Phase 1 (Portfolio Dashboard + multi-deal data + System/Light/Dark switcher + shadow-copy retirement capstone) proceeds via the factory on this foundation.
