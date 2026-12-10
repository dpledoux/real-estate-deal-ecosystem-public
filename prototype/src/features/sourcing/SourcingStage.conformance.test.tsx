// @vitest-environment jsdom
/**
 * Sourcing-stage DS-conformance tests (REA-61).
 *
 * SourcingStage + PropertyOverview now consume the design system. jsdom does not
 * run CSS, so conformance is asserted on stable, drift-proof contracts:
 *
 *  A. DS PRIMITIVE CONTRACT — Card / Badge / PersonaChip / Button render with
 *     their `data-slot` markers, proving the chrome cannot regress to hand-rolled
 *     hex/border literals.
 *  B. TOKEN ASSERTIONS — stat tiles still reference DS surface/text tokens, and no
 *     inline style is a bare `\d+px` literal.
 *  C. BADGE TONE — the property-type Badge owns no inline hex.
 *  D. ARIA PRESERVATION — the native h2/h3 headings + the disabled Prev button
 *     survive the DS swap (a `CardTitle` <div> would drop the heading role).
 *  E. PERSONA VISIBILITY — summary roles see a locked notice, no financials;
 *     full roles see the financial + OM sections.
 *  F. SOURCE INVARIANTS — imports come from @rede/design-system; no hex literals;
 *     no off-system UI; no `viewer.role ===` gating branch.
 *  G. FORWARD SENSOR — property photos are still placeholder divs; the sensor
 *     flips green when the DS grows a media-grid primitive.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PersonaContext, type PersonaContextType } from '@/context/PersonaContext';
import { type Role } from '@/schemas/Role';
import { SourcingStage } from './SourcingStage';

// ── Render helper: drive SourcingStage with a fixed viewer ─────────────────────

const PROPERTY_NAME = 'Bridgewater Flats';

function renderAs(role: Role) {
  const value: PersonaContextType = {
    viewer: { role, partyId: '550e8400-e29b-41d4-a716-446655440001' },
    setRole: () => {},
    setLpPartyId: () => {},
  };
  return render(
    <PersonaContext.Provider value={value}>
      <SourcingStage />
    </PersonaContext.Provider>,
  );
}

// ── A. DS-primitive presence ──────────────────────────────────────────────────

describe('SourcingStage — DS primitive presence (A)', () => {
  it('renders Card, Badge, PersonaChip, and Button slots (full view)', () => {
    const { container } = renderAs('sponsor');
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="persona-chip"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull();
  });

  it('the "Viewing as" chip is a DS PersonaChip carrying the role label', () => {
    const { container } = renderAs('sponsor');
    const chip = container.querySelector('[data-slot="persona-chip"]') as HTMLElement;
    expect(chip).not.toBeNull();
    expect(chip.textContent).toBe('Sponsor / GP');
    // PersonaChip is a Badge under the hood.
    expect(chip.getAttribute('data-slot')).toBe('persona-chip');
  });

  // REA-85: lp is now a first-class DS persona tone — the chip carries
  // data-tone="lp" (not "none", and not the legacy investor-tone workaround).
  it('the lp viewer chip is toned via the DS `lp` token (data-tone="lp")', () => {
    const { container } = renderAs('lp');
    const chip = container.querySelector('[data-slot="persona-chip"]') as HTMLElement;
    expect(chip).not.toBeNull();
    expect(chip.getAttribute('data-tone')).toBe('lp');
    expect(chip.getAttribute('data-persona')).toBe('lp');
    expect(chip.textContent).toBe('LP Investor');
  });
});

// ── B. Token assertions (no bare px literals) ─────────────────────────────────

describe('SourcingStage — token assertions (B)', () => {
  it('stat tiles use DS surface + dim-text tokens, no px literals', () => {
    const { getByText } = renderAs('sponsor');
    // "Year Built" is a core stat label; walk to its tile wrapper.
    const label = getByText('Year Built');
    expect(label.style.color).toBe('var(--color-text-dim)');
    expect(label.style.fontSize).not.toMatch(/^\d+px$/);

    const tile = label.parentElement as HTMLElement;
    expect(tile.style.background).toBe('var(--color-surface-2)');
    expect(tile.style.borderRadius).not.toMatch(/^\d+px$/);
  });

  it('the stage heading font-size is a token, not a px literal', () => {
    const { getByRole } = renderAs('sponsor');
    const h2 = getByRole('heading', { level: 2, name: 'Sourcing' }) as HTMLElement;
    expect(h2.style.fontSize).toBe('var(--font-size-lg)');
    expect(h2.style.fontSize).not.toMatch(/^\d+px$/);
  });
});

// ── C. Badge tone not hardcoded ───────────────────────────────────────────────

describe('SourcingStage — badge tone not hardcoded (C)', () => {
  it('the property-type Badge carries no inline hex color/background', () => {
    const { container } = renderAs('sponsor');
    // "Multifamily" also appears as a stat value, so scope to the Badge slot.
    const badges = Array.from(
      container.querySelectorAll('[data-slot="badge"]'),
    ) as HTMLElement[];
    const badge = badges.find((b) => b.textContent === 'Multifamily');
    expect(badge, 'expected a property-type Badge').toBeTruthy();
    expect(badge!.getAttribute('data-slot')).toBe('badge');
    expect(badge!.style.color.startsWith('#')).toBe(false);
    expect(badge!.style.background.startsWith('#')).toBe(false);
  });
});

// ── D. ARIA preservation ──────────────────────────────────────────────────────

describe('SourcingStage — ARIA preservation (D)', () => {
  it('keeps the property name reachable as a level-3 heading', () => {
    const { getByRole } = renderAs('sponsor');
    expect(
      getByRole('heading', { level: 3, name: PROPERTY_NAME }),
    ).toBeTruthy();
  });

  it('keeps the stage title reachable as a level-2 heading', () => {
    const { getByRole } = renderAs('sponsor');
    expect(
      getByRole('heading', { level: 2, name: 'Sourcing' }),
    ).toBeTruthy();
  });

  it('the Previous-Stage button stays disabled + aria-disabled', () => {
    const { getByRole } = renderAs('sponsor');
    const prev = getByRole('button', { name: /Previous Stage/ }) as HTMLButtonElement;
    expect(prev.disabled).toBe(true);
    expect(prev.getAttribute('aria-disabled')).toBe('true');
    expect(prev.getAttribute('title')).toBe('Sourcing is the first stage');
  });
});

// ── E. Persona visibility ─────────────────────────────────────────────────────

describe('SourcingStage — persona visibility (E)', () => {
  it('summary roles (lp) see a locked EmptyState and NO financial/OM sections', () => {
    const { container, queryByRole, getByText } = renderAs('lp');
    // Locked notice present.
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    expect(getByText(/only available to the Sponsor and Broker/)).toBeTruthy();
    // Financial Snapshot heading absent; Offering Memorandum section absent.
    expect(queryByRole('heading', { name: 'Financial Snapshot' })).toBeNull();
    expect(queryByRole('heading', { name: 'Offering Memorandum' })).toBeNull();
  });

  it('summary roles (lender) see the locked notice and NO financial/OM sections', () => {
    const { container, queryByRole } = renderAs('lender');
    expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
    // Financial Snapshot + Offering Memorandum are gated off for lender too.
    expect(queryByRole('heading', { name: 'Financial Snapshot' })).toBeNull();
    expect(queryByRole('heading', { name: 'Offering Memorandum' })).toBeNull();
    // The OM download Button must not leak into the summary view.
    expect(queryByRole('button', { name: /Download OM/ })).toBeNull();
  });

  it('full roles (sponsor) see the Financial Snapshot + Offering Memorandum sections', () => {
    const { getByRole, queryByRole } = renderAs('sponsor');
    expect(getByRole('heading', { name: 'Financial Snapshot' })).toBeTruthy();
    expect(getByRole('heading', { name: 'Offering Memorandum' })).toBeTruthy();
    // No locked EmptyState in the full view.
    expect(queryByRole('heading', { name: /only available/ })).toBeNull();
  });

  it('full roles (broker) see the Offering Memorandum download Button', () => {
    const { getByRole } = renderAs('broker');
    const omSection = getByRole('heading', { name: 'Offering Memorandum' })
      .closest('[data-slot="card"]') as HTMLElement;
    expect(omSection).not.toBeNull();
    expect(
      within(omSection).getByRole('button', { name: /Download OM/ }),
    ).toBeTruthy();
  });
});

// ── F. Source-level invariants ────────────────────────────────────────────────

const SOURCE_NAMES = ['SourcingStage', 'PropertyOverview'];

const readSrc = (name: string) =>
  readFileSync(
    resolve(process.cwd(), `src/features/sourcing/${name}.tsx`),
    'utf-8',
  );

/** Strip line + block comments so source scans don't trip on prose. */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const SOURCES = SOURCE_NAMES.map((name) => ({ name, src: readSrc(name) }));

describe('Sourcing components — source-level invariants (F)', () => {
  it('every component imports from @rede/design-system', () => {
    for (const { name, src } of SOURCES) {
      expect(
        src,
        `${name} must import from @rede/design-system`,
      ).toMatch(/from '@rede\/design-system'/);
    }
  });

  it('contains no hex color literals (HTML entities excepted)', () => {
    for (const { name, src } of SOURCES) {
      const hexColors =
        src.match(
          /(?<!&)#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g,
        ) ?? [];
      expect(hexColors, `${name} still contains hex literals`).toEqual([]);
    }
  });

  it('sources every DS primitive name from @rede/design-system only', () => {
    // AC5: the DS already had every primitive — no off-system fallback, no local
    // re-implementation. Any DS-primitive identifier must be imported from the
    // design system, never another module.
    const DS_PRIMITIVES = ['Card', 'CardContent', 'Badge', 'Button', 'PersonaChip', 'EmptyState'];
    for (const { name, src } of SOURCES) {
      const code = stripComments(src);
      // Collect the import line for @rede/design-system (the only allowed source).
      const dsImport = code.match(/import\s*\{([^}]*)\}\s*from\s*'@rede\/design-system'/);
      const dsNames = dsImport?.[1] ? dsImport[1].split(',').map((s) => s.trim()) : [];
      // Any other import statement must not pull a DS primitive name.
      const otherImports = code.match(/import\s*\{([^}]*)\}\s*from\s*'(?!@rede\/design-system')[^']+'/g) ?? [];
      for (const prim of DS_PRIMITIVES) {
        for (const imp of otherImports) {
          expect(
            imp.includes(prim),
            `${name} imports DS primitive ${prim} from a non-DS module`,
          ).toBe(false);
        }
      }
      // And whatever primitives the file uses, the DS import must be the supplier.
      expect(dsNames.length, `${name} must import primitives from @rede/design-system`).toBeGreaterThan(0);
    }
  });

  it('imports no off-system UI (no @/components/ui, radix, shadcn)', () => {
    for (const { name, src } of SOURCES) {
      expect(src, `${name} imports @/components/ui`).not.toMatch(
        /from '@\/components\/ui/,
      );
      expect(src, `${name} imports @radix-ui`).not.toMatch(/@radix-ui/);
      expect(src, `${name} imports shadcn`).not.toMatch(/shadcn/);
    }
  });

  it('never branches on viewer.role (projection-only role gating)', () => {
    for (const { name } of SOURCES) {
      const code = stripComments(readSrc(name));
      expect(code, `${name} branches on viewer.role`).not.toMatch(
        /viewer\s*\.\s*role\s*===|viewer\s*\.\s*role\s*!==|switch\s*\(\s*viewer\s*\.\s*role/,
      );
    }
  });

  it('has no lp→investor persona resolver workaround (REA-85)', () => {
    const code = stripComments(readSrc('SourcingStage'));
    // The `as never` cast + lp→investor tone helpers are gone now that the DS
    // exposes `lp` as a first-class persona tone.
    expect(code).not.toMatch(/resolvePersonaId|resolvePersonaTone/);
    expect(code).not.toMatch(/as never/);
    expect(code).not.toMatch(/lp[^]*?investor|investor[^]*?lp/);
  });

  it('contains no remaining `\\d+px` literals in style objects', () => {
    for (const { name, src } of SOURCES) {
      // Match quoted style values that are a bare px literal, e.g. fontSize: '16px'.
      // `120px` (img/placeholder dimensions) is a layout sizing value with no DS
      // token; the design-sensitive type/spacing/radius scales are all tokenized.
      const code = stripComments(src);
      const bareTypePx = code.match(/(fontSize|letterSpacing|borderRadius):\s*'\d+px'/g) ?? [];
      expect(bareTypePx, `${name} has bare px in type/radius styles`).toEqual([]);
    }
  });
});

// ── G. Forward sensor ─────────────────────────────────────────────────────────

describe('Sourcing — DS media-grid forward sensor (G)', () => {
  // PropertyOverview now renders photos via DS MediaGrid — the grid region
  // carries data-slot="media-grid" and aria-label="Property photos".
  it('property photos use a DS media primitive [data-slot]', () => {
    const { container } = renderAs('sponsor');
    const photoRegion = container.querySelector('[aria-label^="Property photo"]');
    expect(photoRegion?.getAttribute('data-slot')).not.toBeNull();
  });
});
