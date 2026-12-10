// @vitest-environment jsdom
/**
 * OMUploadArea DS-conformance tests (REA-70).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * OMUploadArea consumes the design system in TWO ways, each asserted with the
 * matching technique (jsdom does not run CSS, so DS primitives are checked on
 * their stable data-attribute contract, residual inline styles on their CSS-var
 * reference):
 *
 *  1. DS PRIMITIVES (Card / Button) — the file-received surface is a <Card> and
 *     the download control is a <Button variant="outline" size="sm">. We assert
 *     their `data-slot` / `data-variant` / `data-size` attributes (not computed
 *     style), proving they cannot drift back to a hand-rolled div/button literal.
 *
 *  2. RESIDUAL INLINE-STYLE TYPOGRAPHY — the remaining inline styles (section
 *     title, file name, subtitle, timestamp, dropzone hint) must reference DS
 *     typography tokens (var(--font-size-*)), never a raw px literal. The display
 *     emoji glyphs keep their 32px/28px sizing as documented exceptions until the
 *     DS ships a display type scale.
 *
 * A source-level introspection block backstops the render assertions: it reads
 * the component source and fails if any design-token position regresses to a
 * literal (hex / rgba / numeric fontWeight / non-allow-listed px fontSize).
 *
 * Behavior / ARIA / role preservation (AC4): the download aria-label, the
 * presentation dropzone, the native <h4> heading (REA-50 role-drop guard), and
 * the alert side effects are all asserted to be intact after the DS swap.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OMUploadArea } from './OMUploadArea';

// ── 1. Render-level: DS primitive contracts ───────────────────────────────────

describe('OMUploadArea — DS primitive conformance (REA-70)', () => {
  it('AC1: renders a DS Card surface for the received file', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
  });

  it('AC1: download control is a DS Button (outline / sm), not a hand-rolled button', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    const button = container.querySelector('[data-slot="button"]') as HTMLElement;
    expect(button).not.toBeNull();
    expect(button.getAttribute('data-variant')).toBe('outline');
    expect(button.getAttribute('data-size')).toBe('sm');
  });
});

// ── 2. Render-level: ARIA / behavior preservation (AC4) ───────────────────────

describe('OMUploadArea — ARIA + behavior preserved across DS swap (REA-70)', () => {
  beforeEach(() => {
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AC4: download button preserves its aria-label after the DS swap', () => {
    const { getByRole } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    expect(
      getByRole('button', { name: 'Download Offering Memorandum' }),
    ).toBeDefined();
  });

  it('AC4: dropzone keeps its presentation role + aria-label', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    const dropzone = container.querySelector('[role="presentation"]') as HTMLElement;
    expect(dropzone).not.toBeNull();
    expect(dropzone.getAttribute('aria-label')).toBe('File upload area (mock)');
  });

  it('AC4: section title is a native <h4> (REA-50 heading-role guard)', () => {
    const { getByRole } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    // A DS primitive that rendered a <div> here would silently drop the heading
    // role; assert the level-4 heading still resolves by role.
    expect(getByRole('heading', { level: 4 })).toBeDefined();
  });

  it('AC4: clicking download with a url alerts the download string', () => {
    const alertSpy = vi.spyOn(window, 'alert');
    const { getByRole } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    (getByRole('button', { name: 'Download Offering Memorandum' }) as HTMLElement).click();
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0]![0]).toContain('https://example.com/om.pdf');
  });

  it('AC4: clicking download with no url alerts "OM not available"', () => {
    const alertSpy = vi.spyOn(window, 'alert');
    const { getByRole } = render(
      <OMUploadArea label="Test OM" downloadUrl={undefined} />,
    );
    (getByRole('button', { name: 'Download Offering Memorandum' }) as HTMLElement).click();
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0]![0]).toBe('OM not available');
  });
});

// ── 3. Render-level: residual inline-style typography tokens ───────────────────

describe('OMUploadArea — inline styles use DS tokens (no raw px)', () => {
  it('AC2: section <h4> uses font-size-base token (no raw px)', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    const h4 = container.querySelector('h4') as HTMLElement;
    expect(h4.style.fontSize).toBe('var(--font-size-base)');
    expect(h4.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC2: file-name <p> uses font-size-base token (no raw px)', () => {
    const { container } = render(
      <OMUploadArea label="File subtitle" downloadUrl="https://example.com/om.pdf" />,
    );
    const fileName = Array.from(container.querySelectorAll<HTMLElement>('p')).find(
      (p) => p.textContent?.startsWith('File received:'),
    ) as HTMLElement;
    expect(fileName).toBeDefined();
    expect(fileName.style.fontSize).toBe('var(--font-size-base)');
    expect(fileName.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC2: subtitle <p> uses font-size-sm token (no raw px)', () => {
    const { container } = render(
      <OMUploadArea label="UniqueSubtitleLabel" downloadUrl="https://example.com/om.pdf" />,
    );
    const subtitle = Array.from(container.querySelectorAll<HTMLElement>('p')).find(
      (p) => p.textContent === 'UniqueSubtitleLabel',
    ) as HTMLElement;
    expect(subtitle).toBeDefined();
    expect(subtitle.style.fontSize).toBe('var(--font-size-sm)');
    expect(subtitle.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC2: timestamp <p> uses font-size-2xs token (no raw px)', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    const timestamp = Array.from(container.querySelectorAll<HTMLElement>('p')).find(
      (p) => p.textContent?.startsWith('Uploaded '),
    ) as HTMLElement;
    expect(timestamp).toBeDefined();
    expect(timestamp.style.fontSize).toBe('var(--font-size-2xs)');
    expect(timestamp.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC2: dropzone hint <p> uses font-size-2xs token (no raw px)', () => {
    const { container } = render(
      <OMUploadArea label="Test OM" downloadUrl="https://example.com/om.pdf" />,
    );
    const hint = Array.from(container.querySelectorAll<HTMLElement>('p')).find(
      (p) => p.textContent?.includes('max 50 MB'),
    ) as HTMLElement;
    expect(hint).toBeDefined();
    expect(hint.style.fontSize).toBe('var(--font-size-2xs)');
    expect(hint.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ── 4. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const COMPONENT_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/features/sourcing-loi/OMUploadArea.tsx'),
  'utf-8',
);

describe('OMUploadArea — source-level AC invariants (REA-70)', () => {
  it('AC1: imports DS primitives from @rede/design-system', () => {
    expect(COMPONENT_SOURCE).toMatch(/@rede\/design-system/);
  });

  it('AC2: contains no hex color literals', () => {
    // Exclude HTML numeric character entities (&#128196; etc. — the emoji
    // glyphs), which are decimal entity refs, not CSS hex colors. A real hex
    // color literal is a `#` NOT preceded by `&`.
    expect(COMPONENT_SOURCE.match(/(?<!&)#[0-9a-fA-F]{3,8}\b/)).toBeNull();
  });

  it('AC2: contains no rgba() literals', () => {
    expect(COMPONENT_SOURCE.includes('rgba(')).toBe(false);
  });

  it('AC2: every fontWeight is a var(--…) reference, never a numeric literal', () => {
    expect(COMPONENT_SOURCE).not.toMatch(/fontWeight:\s*[0-9]/);
  });

  it('AC2: every raw px fontSize is an allow-listed display glyph (32px / 28px)', () => {
    const ALLOWED = new Set(['32px', '28px']);
    const matches = Array.from(
      COMPONENT_SOURCE.matchAll(/fontSize:\s*'(\d+px)'/g),
    ).map((m) => m[1]!);
    const offending = matches.filter((px) => !ALLOWED.has(px));
    expect(offending).toEqual([]);
  });
});

// ── 5. expected_failure sensor (model-upgrade canary) ─────────────────────────
//
// The display-scale emoji glyphs (32px file icon, 28px dropzone icon) are
// unavoidably raw because tokens.css has no display type scale above
// --font-size-base. When the DS ships a --font-size-display scale these glyphs
// become tokenizable and this assertion (zero raw fontSize px) flips GREEN.
// An unexpected PASS = the DS grew the scale → tokenize the glyphs.
describe('OMUploadArea — expected failure (DS display-scale gap, REA-70)', () => {
  it.fails(
    'no raw-px fontSize at all (flips green when DS ships display-scale tokens)',
    () => {
      const src = readFileSync(
        resolve(process.cwd(), 'src/features/sourcing-loi/OMUploadArea.tsx'),
        'utf-8',
      );
      // Fails RED today because 32px/28px exist; flips GREEN when DS ships display scale.
      expect(src).not.toMatch(/fontSize:\s*'\d+px'/);
    },
  );
});
