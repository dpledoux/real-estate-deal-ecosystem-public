// @vitest-environment jsdom
/**
 * PropertySummary DS-conformance tests (REA-68).
 *
 * Asserts that the chrome is built on DS primitives (Card / CardHeader /
 * CardContent / Badge), that every design-sensitive inline survivor uses a
 * `var(--token)` reference rather than a hardcoded literal, that the Badge is
 * token-driven (no inline hex), and that ARIA contracts (the level-3 heading and
 * the "Property summary" stat group) survive the DS swap.
 *
 * jsdom does NOT resolve CSS custom properties, so token assertions read the
 * inline `style` contract (e.g. `el.style.fontSize === 'var(--font-size-lg)'`),
 * not the computed cascade.
 *
 * Section G seeds the forward sensor: the stat cells are hand-rolled because the
 * DS has no `stat` primitive yet — that single it.fails flips green the day a DS
 * Stat pattern lands.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PropertySummary } from './PropertySummary';
import { type Property } from '@/schemas/Property';

// ── Local fixture (all conditional branches present) ───────────────────────────

function makeProperty(overrides: Partial<Property> = {}): Property {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Bridgewater Flats',
    addressLine1: '1200 Riverside Dr',
    addressLine2: 'Suite 400',
    city: 'Austin',
    state: 'TX',
    postalCode: '78701',
    market: 'Austin MSA',
    submarket: 'East Riverside',
    propertyType: 'multifamily',
    units: 248,
    yearBuilt: 1998,
    condition: 'good',
    currentAvgRent: 1450,
    marketAvgRent: 1600,
    occupancyPct: 0.94,
    currentNoi: 2_400_000,
    askingPrice: 42_000_000,
    rentRoll: [],
    photos: [],
    ...overrides,
  };
}

const ACQUISITION_PRICE = 40_000_000;

function renderSummary(overrides: Partial<Property> = {}) {
  const property = makeProperty(overrides);
  return { property, ...render(<PropertySummary property={property} acquisitionPrice={ACQUISITION_PRICE} />) };
}

describe('PropertySummary — DS conformance', () => {
  // ── A. DS primitives present ──────────────────────────────────────────────
  describe('A. DS primitives present', () => {
    it('renders Card / CardHeader / CardContent / Badge DS slots', () => {
      const { container } = renderSummary();
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="card-header"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="card-content"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="badge"]')).not.toBeNull();
    });
  });

  // ── B. Token assertions on inline survivors ───────────────────────────────
  describe('B. Token assertions on inline survivors', () => {
    it('H3 property name uses font-size-lg + font-weight-bold tokens (no literals)', () => {
      const { getByRole, property } = renderSummary();
      const h3 = getByRole('heading', { level: 3, name: property.name });
      expect(h3.style.fontSize).toBe('var(--font-size-lg)');
      expect(h3.style.fontWeight).toBe('var(--font-weight-bold)');
      // Negative guards — no hardcoded primitives leaked through.
      expect(h3.style.fontSize).not.toMatch(/^\d+px$/);
      expect(h3.style.fontWeight).not.toMatch(/^\d+$/);
      expect(h3.style.fontSize).not.toMatch(/^#/);
    });

    it('address uses the font-size-base token (no literal px)', () => {
      const { getByText } = renderSummary();
      const address = getByText(/1200 Riverside Dr/);
      expect(address.style.fontSize).toBe('var(--font-size-base)');
      expect(address.style.fontSize).not.toMatch(/^\d+px$/);
      expect(address.style.fontSize).not.toMatch(/^#/);
    });

    it('stat labels use font-size-xs / letter-spacing-caps / font-weight-semibold tokens', () => {
      const { getByText } = renderSummary();
      const label = getByText('Units');
      expect(label.style.fontSize).toBe('var(--font-size-xs)');
      expect(label.style.letterSpacing).toBe('var(--letter-spacing-caps)');
      expect(label.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(label.style.fontSize).not.toMatch(/^\d+px$/);
      expect(label.style.fontWeight).not.toMatch(/^\d+$/);
      expect(label.style.letterSpacing).not.toMatch(/^[\d.]+em$/);
    });

    it('stat values use font-size-md + font-weight-bold tokens', () => {
      const { getByText } = renderSummary();
      // "248" is the Units stat value.
      const value = getByText('248');
      expect(value.style.fontSize).toBe('var(--font-size-md)');
      expect(value.style.fontWeight).toBe('var(--font-weight-bold)');
      expect(value.style.fontSize).not.toMatch(/^\d+px$/);
      expect(value.style.fontWeight).not.toMatch(/^\d+$/);
    });

    it('market label uses font-size-xs / font-weight-semibold / letter-spacing-label tokens', () => {
      const { getByText } = renderSummary();
      const marketLabel = getByText('Market:');
      expect(marketLabel.style.fontSize).toBe('var(--font-size-xs)');
      expect(marketLabel.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(marketLabel.style.letterSpacing).toBe('var(--letter-spacing-label)');
      expect(marketLabel.style.fontSize).not.toMatch(/^\d+px$/);
      expect(marketLabel.style.fontWeight).not.toMatch(/^\d+$/);
      expect(marketLabel.style.letterSpacing).not.toMatch(/^[\d.]+em$/);
    });
  });

  // ── C. Badge not hardcoded ────────────────────────────────────────────────
  describe('C. Badge not hardcoded', () => {
    it('the DS Badge carries no inline hex color or background', () => {
      const { container } = renderSummary();
      const badge = container.querySelector('[data-slot="badge"]') as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.style.color).not.toMatch(/^#/);
      expect(badge.style.background).not.toMatch(/^#/);
      expect(badge.style.backgroundColor).not.toMatch(/^#/);
      // The asset-class label still renders inside the badge.
      expect(badge.textContent).toBe('Multifamily');
    });
  });

  // ── D. ARIA preservation ──────────────────────────────────────────────────
  describe('D. ARIA preservation', () => {
    it('the property name resolves as a level-3 heading (NOT a CardTitle div)', () => {
      const { getByRole, property } = renderSummary();
      const h3 = getByRole('heading', { level: 3, name: property.name });
      expect(h3.tagName).toBe('H3');
      expect(h3.getAttribute('data-slot')).toBe('card-title');
    });

    it('the primary stat grid keeps its role="group" aria-label="Property summary"', () => {
      const { getByRole } = renderSummary();
      expect(getByRole('group', { name: 'Property summary' })).toBeTruthy();
    });

    it('renders the 4 primary stat labels (anti-gaming: blocks deleting stat blocks)', () => {
      const { getByText } = renderSummary();
      expect(getByText('Property Name')).toBeTruthy();
      expect(getByText('Units')).toBeTruthy();
      expect(getByText('Year Built')).toBeTruthy();
      expect(getByText('Acquisition Price')).toBeTruthy();
    });
  });

  // ── E. Edge cases ─────────────────────────────────────────────────────────
  describe('E. Edge cases', () => {
    it('renders without crashing when optional fields are omitted', () => {
      const { container, queryByText } = renderSummary({
        submarket: undefined,
        askingPrice: undefined,
        currentNoi: undefined,
        addressLine2: undefined,
      });
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
      // Conditional rows do not appear when their source field is absent.
      expect(queryByText(/^Submarket:/)).toBeNull();
      expect(queryByText('Asking Price')).toBeNull();
      expect(queryByText('T-12 NOI')).toBeNull();
    });
  });

  // ── F. Source-level invariants ────────────────────────────────────────────
  describe('F. Source-level invariants', () => {
    // Vitest runs with cwd = prototype/, so resolve the source from the package root.
    const source = readFileSync(
      resolve(process.cwd(), 'src/features/sourcing-loi/PropertySummary.tsx'),
      'utf8',
    );

    it('contains no raw hex color literals', () => {
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    });

    it('imports its chrome from @rede/design-system', () => {
      expect(source).toMatch(/from '@rede\/design-system'/);
    });

    it('never branches on viewer.role (projection is the only gate)', () => {
      expect(source).not.toMatch(/viewer\.role/);
    });

    it('retains no design-sensitive raw px string literals', () => {
      expect(source).not.toContain("'18px'");
      expect(source).not.toContain("'15px'");
      expect(source).not.toContain("'13px'");
      expect(source).not.toContain("'12px'");
      expect(source).not.toContain("'11px'");
      expect(source).not.toContain("'10px'");
    });
  });

  // ── G. Forward sensor (expected failure) ──────────────────────────────────
  describe('G. Forward sensor (expected failure)', () => {
    // EXACTLY ONE it.fails — flips green when a DS Stat primitive lands and the
    // hand-rolled stat cells are wrapped in [data-slot="stat"].
    // pending DS Stat primitive
    it.fails('(AC5-seed) stat cells wrapped in DS stat primitive once DS ships stat pattern', () => {
      const { container } = renderSummary();
      expect(container.querySelector('[data-slot="stat"]')).not.toBeNull();
    });
  });
});
