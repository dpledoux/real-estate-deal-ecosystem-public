#!/usr/bin/env node
/*
 * Installs a thin `pre-push` shim into this repo's git hooks directory.
 * The shim execs the committed .githooks/pre-push, so the real gate logic stays
 * version-controlled and edits to the hook are live without re-installing.
 *
 * SURGICAL: only writes `pre-push`, leaving any other hooks (e.g. graphify's
 * post-checkout / post-commit) untouched.
 *
 * FAIL-SOFT: wired into the root `prepare` script, so it runs on every
 * `npm install`. It must NEVER break install / CI - any error is reported and
 * swallowed (always exits 0).
 */
import { execSync } from 'node:child_process';
import { writeFileSync, chmodSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

function git(args) {
  return execSync(`git ${args}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

try {
  const root = git('rev-parse --show-toplevel');
  const hooksDir = resolve(root, git('rev-parse --git-path hooks'));
  if (!existsSync(hooksDir)) mkdirSync(hooksDir, { recursive: true });

  const shim = [
    '#!/bin/sh',
    '# Installed by scripts/install-hooks.mjs (npm run setup:hooks). Do not edit.',
    '# Real gate logic lives in the committed .githooks/pre-push (edits are live).',
    'root="$(git rev-parse --show-toplevel)"',
    'exec sh "$root/.githooks/pre-push" "$@"',
    '',
  ].join('\n');

  const target = resolve(hooksDir, 'pre-push');
  writeFileSync(target, shim, 'utf8');
  try { chmodSync(target, 0o755); } catch { /* Windows: git runs hooks via sh regardless of the exec bit */ }

  const preserved = readdirSync(hooksDir).filter((f) => f !== 'pre-push' && !f.endsWith('.sample'));
  console.log(`pre-push gate installed -> ${target}`);
  if (preserved.length) console.log(`  preserved existing hooks: ${preserved.join(', ')}`);
  console.log('  runs the committed .githooks/pre-push on every `git push` (skips factory/* branches).');
} catch (err) {
  console.warn(`[setup:hooks] skipped - could not install pre-push hook: ${err && err.message ? err.message : err}`);
  // fail-soft: never break npm install / CI
}
process.exit(0);
