// @vitest-environment jsdom
/**
 * DocumentPreview DS-conformance tests (REA-56).
 *
 * ── Dual-mode conformance ────────────────────────────────────────────────────
 * DocumentPreview consumes the design system in TWO ways, each asserted with the
 * matching technique (jsdom does not run CSS, so DS primitives are checked on
 * their stable data-attribute contract, residual inline styles on their CSS-var
 * reference):
 *
 *  1. DS PRIMITIVES (Card / Badge) — the preview surface is a <Card> and the
 *     category chip / risk flag / AI-summary label are <Badge> instances. We
 *     assert their `data-slot` / `data-tone` attributes (not computed color),
 *     proving they cannot drift back to a hand-rolled div/span literal.
 *
 *  2. RESIDUAL INLINE-STYLE TYPOGRAPHY — the remaining inline styles (doc title,
 *     meta labels, pdf placeholder, empty state) must reference DS typography /
 *     surface tokens (var(--font-size-*|--font-weight-*|--letter-spacing-*|
 *     --color-*)), never a raw px / hex / numeric-weight literal. The display
 *     emoji glyphs keep their 40px/48px sizing as documented exceptions until
 *     the DS ships a display type scale.
 *
 * A source-level introspection block backstops the render assertions: it reads
 * the component source and fails if any design-token position regresses to a
 * literal (hex / rgba / numeric fontWeight / non-allow-listed px fontSize).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DocumentPreview } from './DocumentPreview';
import { type Document } from '@/schemas/Document';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const uploader: Party = {
  id: '11111111-1111-1111-1111-111111111111',
  role: 'broker',
  personName: 'Morgan Broker',
  firmName: 'Broker Realty',
  email: 'morgan@broker.example',
  isCoSponsor: false,
};

const parties: Party[] = [uploader];

function makeDoc(overrides: Partial<Document> = {}): Document {
  return {
    id: '22222222-2222-2222-2222-222222222222',
    dealId: '99999999-9999-9999-9999-999999999999',
    category: 'phase-i-environmental',
    stage: 'dd',
    title: 'Phase I Environmental Site Assessment',
    visibility: ['sponsor'],
    versions: [
      {
        versionNumber: 1,
        uploadedAt: '2027-01-10T00:00:00.000Z',
        uploadedByPartyId: uploader.id,
        filename: 'phase-i-esa.pdf',
        sizeBytes: 512_000,
        isSigned: false,
      },
    ],
    aiSummary: 'No recognized environmental conditions identified.',
    hasRisk: true,
    ...overrides,
  };
}

// ── 1. Render-level: DS primitive contracts ───────────────────────────────────

describe('DocumentPreview — DS primitive conformance (REA-56)', () => {
  it('AC1: renders a DS Card when a document is provided; null when none', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();

    const { container: emptyContainer } = render(
      <DocumentPreview document={null} parties={parties} />,
    );
    expect(emptyContainer.querySelector('[data-slot="card"]')).toBeNull();
  });

  it('AC2: category chip is a DS Badge using accent + caps tokens (no hex/px)', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    const badge = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ).find((b) => b.textContent === 'Phase I ESA') as HTMLElement;
    expect(badge).toBeDefined();
    // Reads the actual inline style object from the rendered DOM element.
    expect(badge.style.color).toBe('var(--color-accent)');
    expect(badge.style.letterSpacing).toBe('var(--letter-spacing-caps)');
    // Never a hardcoded hex color or raw px letter-spacing.
    expect(badge.style.color).not.toMatch(/^#/);
    expect(badge.style.letterSpacing).not.toMatch(/^\d+px$/);
  });

  it('AC3: risk badge renders a danger-tone DS Badge only when hasRisk', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc({ hasRisk: true })} parties={parties} />,
    );
    const riskBadge = container.querySelector(
      '[data-slot="badge"][data-tone="danger"]',
    ) as HTMLElement;
    expect(riskBadge).not.toBeNull();
    expect(riskBadge.getAttribute('aria-label')).toBe('Document has a flagged risk');
    expect(riskBadge.textContent).toContain('Possible Issue');

    const { container: noRisk } = render(
      <DocumentPreview document={makeDoc({ hasRisk: false })} parties={parties} />,
    );
    expect(
      noRisk.querySelector('[data-slot="badge"][data-tone="danger"]'),
    ).toBeNull();
  });

  it('AC4: AI-summary label renders a warn-tone DS Badge only when aiSummary set', () => {
    const { container } = render(
      <DocumentPreview
        document={makeDoc({ aiSummary: 'Summary text.' })}
        parties={parties}
      />,
    );
    expect(
      container.querySelector('[data-slot="badge"][data-tone="warn"]'),
    ).not.toBeNull();

    const { container: noSummary } = render(
      <DocumentPreview document={makeDoc({ aiSummary: undefined })} parties={parties} />,
    );
    expect(
      noSummary.querySelector('[data-slot="badge"][data-tone="warn"]'),
    ).toBeNull();
  });
});

// ── 2. Render-level: residual inline-style typography / surface tokens ─────────

describe('DocumentPreview — inline styles use DS tokens (no raw px/hex)', () => {
  it('AC5: doc title (h2) uses DS font-size + var(--…) font-weight tokens', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    const title = container.querySelector('h2') as HTMLElement;
    expect(title.style.fontSize).toBe('var(--font-size-base)');
    expect(title.style.fontWeight).toMatch(/^var\(--/);
    expect(title.style.fontSize).not.toMatch(/^\d+px$/);
    expect(title.style.fontWeight).not.toMatch(/^\d+$/);
  });

  it('AC6: meta labels use DS font-size-xs + caps letter-spacing tokens', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    // The MetaItem label spans carry the full caps-label token signature
    // (font-size-xs + bold weight + caps letter-spacing). Filter on the joint
    // signature so the category chip (caps spacing but no font-size) is excluded.
    const labels = Array.from(
      container.querySelectorAll<HTMLElement>('[data-slot="card"] span'),
    ).filter(
      (s) =>
        s.style.fontSize === 'var(--font-size-xs)' &&
        s.style.letterSpacing === 'var(--letter-spacing-caps)',
    );
    expect(labels.length).toBeGreaterThan(0);
    const label = labels[0]!;
    expect(label.style.fontSize).toBe('var(--font-size-xs)');
    expect(label.style.letterSpacing).toBe('var(--letter-spacing-caps)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC7: pdf placeholder surface uses the DS surface-2 token', () => {
    const { container } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    const placeholder = container.querySelector(
      '[role="img"][aria-label^="Preview of"]',
    ) as HTMLElement;
    expect(placeholder).not.toBeNull();
    expect(placeholder.style.background).toBe('var(--color-surface-2)');
    expect(placeholder.style.background).not.toMatch(/^#/);
  });

  it('AC8: empty-state title + subtitle use DS font-size token (no raw px/hex)', () => {
    const { container } = render(
      <DocumentPreview document={null} parties={parties} />,
    );
    const paragraphs = Array.from(
      container.querySelectorAll<HTMLElement>('p'),
    );
    expect(paragraphs.length).toBeGreaterThanOrEqual(2);
    for (const p of paragraphs) {
      expect(p.style.fontSize).toBe('var(--font-size-base)');
      expect(p.style.fontSize).not.toMatch(/^\d+px$/);
    }
    // The empty title font-weight is now a token reference, not a numeric literal.
    const title = paragraphs[0]!;
    expect(title.style.fontWeight).toMatch(/^var\(--/);
    expect(title.style.fontWeight).not.toMatch(/^\d+$/);
  });

  // AC8 (spec): removing the viewer.role branch must not regress the surfaces
  // it gated — the metadata grid (selected state) and the empty state still
  // render their real content for both viewer kinds.
  it('AC8: metadata grid renders document detail in the selected state', () => {
    const { container, getByText, getAllByText } = render(
      <DocumentPreview document={makeDoc()} parties={parties} />,
    );
    // The meta grid exists and is populated with all six labels.
    const grid = container.querySelector(
      '[data-slot="card-content"] > div',
    ) as HTMLElement;
    expect(grid).not.toBeNull();
    expect(grid.style.display).toBe('grid');
    // Labels + resolved values prove the meta grid is populated, not stubbed.
    expect(getByText('Uploaded')).toBeDefined();
    expect(getByText('By')).toBeDefined();
    expect(getByText('Size')).toBeDefined();
    expect(getByText('Version')).toBeDefined();
    expect(getByText('File')).toBeDefined();
    expect(getByText('Morgan Broker')).toBeDefined(); // resolved uploader name
    // Filename appears in both the meta grid and the pdf placeholder.
    expect(getAllByText('phase-i-esa.pdf').length).toBeGreaterThanOrEqual(2);
  });

  it('AC8: empty state renders guidance copy (no viewer-role branch)', () => {
    const { getByText } = render(
      <DocumentPreview document={null} parties={parties} />,
    );
    expect(getByText('Select a document to preview')).toBeDefined();
    expect(
      getByText(/Choose a document from the vault/),
    ).toBeDefined();
  });
});

// ── 3. Source-level AC invariants (static introspection) ──────────────────────
//
// Vitest runs with cwd = prototype/, so resolve the source from the package root.

const COMPONENT_SOURCE = readFileSync(
  resolve(process.cwd(), 'src/features/dd/DocumentPreview.tsx'),
  'utf-8',
);

describe('DocumentPreview — source-level AC invariants (REA-56)', () => {
  it('imports DS primitives from @rede/design-system and no @/components/ui shadow', () => {
    expect(COMPONENT_SOURCE).toMatch(/@rede\/design-system/);
    expect(COMPONENT_SOURCE).not.toMatch(/@\/components\/ui\//);
  });

  it('contains no hex color literals', () => {
    expect(COMPONENT_SOURCE.match(/#[0-9a-fA-F]{3,8}\b/)).toBeNull();
  });

  it('contains no rgba() literals', () => {
    expect(COMPONENT_SOURCE.match(/rgba\(/)).toBeNull();
  });

  it('AC4: every fontWeight is a var(--…) reference, never a numeric literal', () => {
    // This is the REA-56 fix: the two `fontWeight: 500` literals are now tokens.
    // Passes RED → GREEN after the emptyTitle / pdfPlaceholderTitle edit.
    expect(COMPONENT_SOURCE).not.toMatch(/fontWeight:\s*[0-9]/);
  });

  it('every raw px fontSize is an allow-listed display glyph (40px / 48px)', () => {
    const ALLOWED = new Set(['40px', '48px']);
    const matches = Array.from(
      COMPONENT_SOURCE.matchAll(/fontSize:\s*'(\d+px)'/g),
    ).map((m) => m[1]!);
    const offending = matches.filter((px) => !ALLOWED.has(px));
    expect(offending).toEqual([]);
  });

  it('never references a document viewer surface (this pane is the mock preview)', () => {
    expect(COMPONENT_SOURCE).not.toMatch(/\bviewer\s*[.[]/);
  });
});

// ── 4. expected_failure sensor (model-upgrade canary) ─────────────────────────
//
// The display-scale emoji glyphs (40px empty-state icon, 48px pdf-placeholder
// icon) are unavoidably raw because tokens.css has no display type scale above
// --font-size-base (13px). When the DS ships a --font-size-display scale these
// glyphs become tokenizable and this assertion (zero raw fontSize px) flips
// GREEN. An unexpected PASS = the DS grew the scale → tokenize the glyphs.
describe('DocumentPreview — expected failure (DS display-scale gap, REA-56)', () => {
  it.fails(
    'DS gap: display-scale fontSize tokens not yet in tokens.css — 40px/48px glyphs would tokenize when --font-size-display scale ships',
    () => {
      const src = readFileSync(
        resolve(process.cwd(), 'src/features/dd/DocumentPreview.tsx'),
        'utf-8',
      );
      // This fails RED today because 40px/48px exist; flips GREEN when DS ships display scale.
      expect(src).not.toMatch(/fontSize:\s*'\d+px'/);
    },
  );
});
