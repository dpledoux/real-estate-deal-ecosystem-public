// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';

import { PartyAvatar } from '@/patterns/PartyAvatar';
import { DealSummaryCard } from '@/patterns/DealSummaryCard';
import {
  ALL_PARTIES,
  DEAL_BRIDGEWATER,
  PARTIES,
  PERSONA_IDS,
  type PersonaId,
} from '@/patterns/mock-data';

/**
 * REA-21 acceptance — proves PartyAvatar persona fills are an OPAQUE tint over
 * the surface (color-mix against --ds-surface) rather than a transparent tint,
 * so overlapping circles in an AvatarGroup no longer bleed through each other.
 *
 * jsdom CANNOT resolve color-mix() or CSS custom properties via
 * getComputedStyle, so every color assertion is a className / DOM string check —
 * never a computed-style check. AC2 (pixel occlusion) and AC4 (per-theme visual
 * distinguishability) are verified via their token-wiring proxy, as the story
 * brief prescribes.
 */

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
});

/** Read the AvatarFallback className for a given persona's PartyAvatar. */
function fallbackClassFor(persona: PersonaId): string {
  const { container } = render(<PartyAvatar party={PARTIES[persona]} />);
  const fallback = container.querySelector('[data-slot="avatar-fallback"]');
  expect(fallback, `avatar-fallback present for ${persona}`).toBeTruthy();
  return fallback?.getAttribute('class') ?? '';
}

/* ========================================================================== AC1 */
/* Each PERSONA_FILL entry renders as an OPAQUE base:
 * color-mix(in srgb, var(--ds-<persona>) 18%, var(--ds-surface)) — NOT transparent. */

describe('REA-21 AC1 — persona fills mix 18% over --ds-surface (opaque), not transparent', () => {
  it.each(PERSONA_IDS)(
    'persona "%s" fallback bg is color-mix(... 18%%, var(--ds-surface)), never transparent',
    (persona) => {
      const cls = fallbackClassFor(persona);

      // Opaque base: 18% persona token mixed over the surface token.
      const expectedFill = `bg-[color-mix(in_srgb,var(--ds-${persona})_18%,var(--ds-surface))]`;
      expect(cls).toContain(expectedFill);

      // The old transparent recipe must be entirely gone.
      expect(cls).not.toContain('transparent');
      // Sanity: still references the surface token as the mix base.
      expect(cls).toContain('var(--ds-surface)');
    },
  );

  it('every persona is covered (no missing PERSONA_FILL entry)', () => {
    expect(PERSONA_IDS).toHaveLength(7);
    for (const persona of PERSONA_IDS) {
      expect(fallbackClassFor(persona)).toContain(`var(--ds-${persona})`);
    }
  });
});

/* ========================================================================== AC2 */
/* Overlapping avatars (-space-x-2): the front circle must be fully opaque so the
 * one beneath does not bleed through. Pixel occlusion is unverifiable in jsdom —
 * proxy: every fallback bg mixes over var(--ds-surface), never transparent. */

describe('REA-21 AC2 — overlapping avatars are opaque (no transparent fallback bg)', () => {
  it('renders the Bridgewater roster in an overlapping AvatarGroup (-space-x-2)', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_BRIDGEWATER} />);

    const group = container.querySelector('[data-slot="avatar-group"]');
    expect(group, 'avatar-group rendered').toBeTruthy();
    // The overlap mechanism that causes bleed-through if circles are transparent.
    expect(group?.getAttribute('class') ?? '').toContain('-space-x-2');

    const avatars = group?.querySelectorAll('[data-slot="party-avatar"]') ?? [];
    expect(avatars.length).toBe(DEAL_BRIDGEWATER.parties.length);
    expect(avatars.length).toBeGreaterThanOrEqual(2); // genuine overlap exists
  });

  it('NO fallback surface inside the overlapping group is transparent', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_BRIDGEWATER} />);
    const fallbacks = Array.from(
      container.querySelectorAll(
        '[data-slot="avatar-group"] [data-slot="avatar-fallback"]',
      ),
    );
    expect(fallbacks.length).toBeGreaterThanOrEqual(2);

    for (const fb of fallbacks) {
      const cls = fb.getAttribute('class') ?? '';
      // Front circle opacity proxy: surface-backed mix, never transparent.
      expect(cls).toContain('var(--ds-surface)');
      expect(cls).not.toContain('transparent');
    }
  });

  it('every persona, when overlapped, keeps an opaque surface-backed fill', () => {
    const { container } = render(
      <div className="flex -space-x-2">
        {ALL_PARTIES.map((party) => (
          <PartyAvatar key={party.id} party={party} size="sm" />
        ))}
      </div>,
    );
    const fallbacks = Array.from(
      container.querySelectorAll('[data-slot="avatar-fallback"]'),
    );
    expect(fallbacks).toHaveLength(7);
    for (const fb of fallbacks) {
      const cls = fb.getAttribute('class') ?? '';
      expect(cls).toContain('var(--ds-surface)');
      expect(cls).not.toContain('transparent');
    }
  });
});

/* ========================================================================== AC3 */
/* The persona-colored ring-2 is preserved AND wins visually. data-slot=
 * "party-avatar" is the mechanism that stops AvatarGroup's
 * (*:data-[slot=avatar]:ring-background) rule from overriding the persona ring. */

describe('REA-21 AC3 — persona ring preserved and wins via data-slot="party-avatar"', () => {
  it.each(PERSONA_IDS)(
    'persona "%s" keeps ring-2 + ring-[var(--ds-%s)]',
    (persona) => {
      const { container } = render(<PartyAvatar party={PARTIES[persona]} />);
      const root = container.querySelector('[data-slot="party-avatar"]');
      expect(root, 'party-avatar root present').toBeTruthy();
      const cls = root?.getAttribute('class') ?? '';
      expect(cls).toContain('ring-2');
      expect(cls).toContain(`ring-[var(--ds-${persona})]`);
    },
  );

  it('PartyAvatar root carries data-slot="party-avatar", NOT "avatar"', () => {
    const { container } = render(<PartyAvatar party={PARTIES.sponsor} />);
    // The group ring-background rule targets *:data-[slot=avatar]; renaming the
    // slot is exactly what lets the persona ring win.
    expect(container.querySelector('[data-slot="party-avatar"]')).toBeTruthy();
    expect(
      container.querySelector('[data-slot="avatar"]'),
      'root must not expose the default avatar slot the group ring-bg targets',
    ).toBeNull();
  });

  it('inside an AvatarGroup, the group ring-background rule targets a slot the avatars do not use', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_BRIDGEWATER} />);
    const group = container.querySelector('[data-slot="avatar-group"]');
    // The group declares the ring-background override against data-[slot=avatar].
    expect(group?.getAttribute('class') ?? '').toContain(
      '*:data-[slot=avatar]:ring-background',
    );
    // But its child avatars expose data-slot="party-avatar", so the override
    // never matches and the persona ring survives.
    const direct = group?.querySelectorAll(':scope > [data-slot="avatar"]') ?? [];
    expect(direct.length).toBe(0);
    const party = group?.querySelectorAll('[data-slot="party-avatar"]') ?? [];
    expect(party.length).toBeGreaterThanOrEqual(2);
  });
});

/* ========================================================================== AC4 */
/* Per-theme distinguishability: jsdom cannot resolve color-mix, so we assert the
 * token-wiring contract — fills reference var(--ds-surface) (which IS theme-
 * resolved per data-theme) and a distinct per-persona token, in BOTH themes. */

describe('REA-21 AC4 — token wiring is theme-resolved & per-persona distinct (light + dark)', () => {
  it.each(['light', 'dark'])(
    'under data-theme="%s", every fill wires --ds-surface + its own persona token',
    (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const { container } = render(
        <div data-theme={theme}>
          {ALL_PARTIES.map((party) => (
            <PartyAvatar key={party.id} party={party} />
          ))}
        </div>,
      );
      const fallbacks = Array.from(
        container.querySelectorAll('[data-slot="avatar-fallback"]'),
      );
      expect(fallbacks).toHaveLength(7);
      fallbacks.forEach((fb, i) => {
        const party = ALL_PARTIES[i];
        if (!party) return;
        const persona = party.persona;
        const cls = fb.getAttribute('class') ?? '';
        // Theme-resolved base token.
        expect(cls).toContain('var(--ds-surface)');
        // Distinct per-persona token keeps personas distinguishable.
        expect(cls).toContain(`var(--ds-${persona})`);
      });
    },
  );

  it('the fill recipes are mutually distinct by token reference (no two personas share a recipe)', () => {
    // Each persona references its own --ds-<persona> token string, so the
    // recipes are distinct even where two tokens resolve to the same hex today
    // (e.g. lp shares investor's value but references --ds-lp).
    const fills = PERSONA_IDS.map((persona) => {
      const cls = fallbackClassFor(persona);
      const match = cls.match(/bg-\[color-mix[^\]]+\]/);
      expect(match, `fill recipe found for ${persona}`).toBeTruthy();
      return match![0];
    });
    expect(new Set(fills).size).toBe(7);
  });
});
