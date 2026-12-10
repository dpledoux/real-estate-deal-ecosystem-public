// @vitest-environment jsdom
/**
 * REA-85 ACCEPTANCE — "LP investor persona chip renders in its dedicated
 * persona color across every stage, not a gray default."
 *
 * Covers ACs 1–7 (DS catalog + render assertions). AC-8 (build:lib + prototype
 * typecheck/lint/test all exit 0) is verified by the test-verifier running the
 * four gate commands; results recorded in the evidence file.
 *
 * Test-only file. Source-file assertions read the file off disk and grep with
 * toMatch / not.toMatch. Token-equality assertions compare RESOLVED values from
 * tokens.ts (never a hardcoded color literal).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';

import { PersonaChip } from '@/patterns/PersonaChip';
import { PERSONA_IDS, PERSONA_LABEL } from '@/patterns/mock-data';
import { personaDark, personaLight, PERSONA_TOKENS } from '@/tokens';
import { badgeVariants, type BadgeTone } from '@/ui/badge';

const HERE = dirname(fileURLToPath(import.meta.url));
const DS_ROOT = resolve(HERE, '..', '..'); // design-system/
const REPO_ROOT = resolve(DS_ROOT, '..'); // factory-worktrees/REA-85/

const readDs = (rel: string) => readFileSync(resolve(DS_ROOT, rel), 'utf8');
const readProto = (rel: string) => readFileSync(resolve(REPO_ROOT, 'prototype', rel), 'utf8');

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/* ─────────────────────────────────────────────────── AC-1: tone set + render */

describe('AC-1 — DS BadgeTone/PersonaChip tone set includes lp', () => {
  it('badge.tsx tone variants include an lp key', () => {
    const src = readDs('src/ui/badge.tsx');
    // an `lp:` tone key inside the tone variants object
    expect(src).toMatch(/lp:\s*['"`]/);
  });

  it('PersonaChip persona="lp" renders with data-tone="lp" (no TS error — file compiles)', () => {
    const { container } = render(createElement(PersonaChip, { persona: 'lp' }));
    const chip = container.querySelector('[data-slot="persona-chip"]')!;
    expect(chip).toBeTruthy();
    expect(chip.getAttribute('data-tone')).toBe('lp');
  });

  it('BadgeTone type is inhabitable by "lp" (type-level + value-level)', () => {
    // If `lp` were not a member of BadgeTone this assignment would not typecheck.
    const tone: BadgeTone = 'lp';
    expect(tone).toBe('lp');
    // And the cva actually produces a class for it.
    expect(typeof badgeVariants({ tone: 'lp' })).toBe('string');
  });
});

/* ───────────────────────────────────── AC-2: --ds-lp == --ds-investor (both) */

describe('AC-2 — --ds-lp exists and equals --ds-investor in tokens + css', () => {
  it('tokens.ts personaDark/personaLight define --ds-lp equal to --ds-investor', () => {
    expect(personaDark['--ds-lp']).toBeDefined();
    expect(personaLight['--ds-lp']).toBeDefined();
    // strict equality of RESOLVED values, never a hardcoded literal
    expect(personaDark['--ds-lp']).toBe(personaDark['--ds-investor']);
    expect(personaLight['--ds-lp']).toBe(personaLight['--ds-investor']);
  });

  it('ds-tokens.css declares --ds-lp equal to --ds-investor in both theme blocks', () => {
    const css = readDs('src/styles/ds-tokens.css');
    // Extract each --ds-lp / --ds-investor value declaration in source order.
    const grab = (name: string) =>
      [...css.matchAll(new RegExp(`${name}:\\s*([^;]+);`, 'g'))].map((m) =>
        (m[1] ?? '').trim(),
      );
    const lps = grab('--ds-lp');
    const investors = grab('--ds-investor');
    // dark block + light block → two of each
    expect(lps.length).toBe(2);
    expect(investors.length).toBe(2);
    // pairwise equality (block 0 = dark, block 1 = light); resolved values, no literal
    expect(lps[0]).toBe(investors[0]);
    expect(lps[1]).toBe(investors[1]);
  });
});

/* ──────────────────────────── AC-3: PERSONA_IDS / PERSONA_LABEL / PERSONA_TOKENS */

describe('AC-3 — persona catalogs include lp', () => {
  it('PERSONA_IDS includes "lp"', () => {
    expect((PERSONA_IDS as readonly string[]).includes('lp')).toBe(true);
  });

  it('PERSONA_LABEL.lp is defined', () => {
    expect(PERSONA_LABEL.lp).toBeDefined();
    expect(typeof PERSONA_LABEL.lp).toBe('string');
  });

  it('PERSONA_TOKENS contains an entry with id "lp"', () => {
    const entry = PERSONA_TOKENS.find((t) => t.id === 'lp');
    expect(entry).toBeDefined();
    expect(entry!.token).toBe('--ds-lp');
  });
});

/* ──────────────────────── AC-4: badgeVariants + alertVariants reference var(--ds-lp) */

describe('AC-4 — badge.tsx and alert.tsx have an lp tone referencing var(--ds-lp)', () => {
  it('badge.tsx has an lp: tone key referencing var(--ds-lp)', () => {
    const src = readDs('src/ui/badge.tsx');
    // an lp tone key whose value string references var(--ds-lp)
    expect(src).toMatch(/lp:\s*['"`][^'"`]*var\(--ds-lp\)/);
  });

  it('alert.tsx has an lp: tone key referencing var(--ds-lp)', () => {
    const src = readDs('src/ui/alert.tsx');
    expect(src).toMatch(/lp:\s*['"`][^'"`]*var\(--ds-lp\)/);
  });
});

/* ────────────────────── AC-5: Sourcing stages — no `as never`, direct persona */

const SOURCING_FILES: Array<[string, string]> = [
  ['SourcingStage.tsx', 'src/features/sourcing/SourcingStage.tsx'],
  ['SourcingLOIStage.tsx', 'src/features/sourcing-loi/SourcingLOIStage.tsx'],
];

describe('AC-5 — Sourcing stages drop `as never` and pass persona={viewer.role}', () => {
  it.each(SOURCING_FILES)('%s contains zero `as never` casts', (_name, rel) => {
    const src = readProto(rel);
    expect(src).not.toMatch(/as\s+never/);
  });

  it.each(SOURCING_FILES)('%s passes persona={viewer.role} (no cast, no wrapper)', (_name, rel) => {
    const src = readProto(rel);
    expect(src).toMatch(/persona=\{viewer\.role\}/);
  });
});

/* ──────────── AC-6: all 6 stages — no resolvePersonaId/Tone, no lp↔investor map */

const ALL_STAGE_FILES: Array<[string, string]> = [
  ['SourcingStage.tsx', 'src/features/sourcing/SourcingStage.tsx'],
  ['SourcingLOIStage.tsx', 'src/features/sourcing-loi/SourcingLOIStage.tsx'],
  ['AMExitStage.tsx', 'src/features/am-exit/AMExitStage.tsx'],
  ['ClosingStage.tsx', 'src/features/closing/ClosingStage.tsx'],
  ['DDStage.tsx', 'src/features/dd/DDStage.tsx'],
  ['UnderwritingStage.tsx', 'src/features/underwriting/UnderwritingStage.tsx'],
];

describe('AC-6 — stages contain no resolvePersonaId/Tone defs and no lp↔investor literal map', () => {
  it.each(ALL_STAGE_FILES)('%s has no resolvePersonaId/resolvePersonaTone definitions', (_name, rel) => {
    const src = readProto(rel);
    expect(src).not.toMatch(/resolvePersonaId/);
    expect(src).not.toMatch(/resolvePersonaTone/);
  });

  it.each(ALL_STAGE_FILES)('%s has no lp↔investor literal mapping pairs', (_name, rel) => {
    const src = readProto(rel);
    // a same-line literal pairing of lp and investor (the old hand-mapping)
    expect(src).not.toMatch(/lp[^\n]*investor/);
    expect(src).not.toMatch(/investor[^\n]*lp/);
  });
});

/* ──────────────────── AC-7: rendered lp chip is genuinely lp-colored (not gray) */

describe('AC-7 — rendered lp chip resolves to the lp token, not a gray default', () => {
  it('data-tone="lp" (not none/absent) and className references var(--ds-lp)', () => {
    const { container } = render(createElement(PersonaChip, { persona: 'lp' }));
    const chip = container.querySelector('[data-slot="persona-chip"]')!;
    expect(chip).toBeTruthy();
    expect(chip.getAttribute('data-tone')).toBe('lp');
    expect(chip.getAttribute('data-tone')).not.toBe('none');
    expect(chip.className).toContain('var(--ds-lp)');
  });

  it('token equality holds: personaDark[--ds-lp] === personaDark[--ds-investor]', () => {
    // not a hardcoded literal — compares resolved token values
    expect(personaDark['--ds-lp']).toBe(personaDark['--ds-investor']);
  });
});

/* ── forward-sensor / expected_failure: lp owns a distinct color (red on main) ──
 * Today lp intentionally MIRRORS investor (AC-2/AC-7). This expected_failure is
 * the model-upgrade / future-story sensor: when lp earns its own palette entry,
 * this flips green and signals the divergence shipped. It must stay red now.
 */
describe('expected_failure (forward sensor) — lp diverges from investor', () => {
  it.fails('personaDark[--ds-lp] !== personaDark[--ds-investor] (fails until lp gets its own color)', () => {
    expect(personaDark['--ds-lp']).not.toBe(personaDark['--ds-investor']);
  });
});
