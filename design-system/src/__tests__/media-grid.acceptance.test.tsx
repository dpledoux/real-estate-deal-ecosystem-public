// @vitest-environment jsdom
/**
 * REA-93 acceptance — MediaGrid + MediaGridItem primitive.
 *
 * AC1: MediaGrid + MediaGridItem exported from both barrels (@/lib, @/index).
 * AC2: data-slot="media-grid" on the container; data-slot="media-grid-item" on
 *      each photo cell — the prototype's forward sensor asserts these.
 * AC3: loading → skeletons; broken src → fallback div (no console.error from
 *      our code); empty list → empty-state, not a broken grid.
 * AC4: token-only styling — gap-[var(--ds-space-3)], rounded-[var(--ds-radius)];
 *      conformance: resolveVar asserts the REAL DS token values from themedTokens.
 * AC5: this suite IS the shipped conformance test.
 * AC6: each img carries meaningful alt; grid region is labelable (aria-label +
 *      role="region").
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';

import {
  MediaGrid as MediaGridLib,
  MediaGridItem as MediaGridItemLib,
  type MediaPhoto,
} from '@/lib';
import {
  MediaGrid as MediaGridIdx,
  MediaGridItem as MediaGridItemIdx,
} from '@/index';

import { themedTokens } from '@/tokens';
import { mountDsRoot, resolveVar } from './helpers';

const PHOTOS: MediaPhoto[] = [
  { id: 'a', src: 'https://example.com/a.jpg', alt: 'Building exterior' },
  { id: 'b', src: 'https://example.com/b.jpg', alt: 'Unit kitchen' },
  { id: 'c', src: 'https://example.com/c.jpg', alt: 'Common area lobby' },
];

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
  vi.restoreAllMocks();
});

/* ================================================================ AC1 */

describe('REA-93 AC1 — MediaGrid + MediaGridItem exported from both barrels', () => {
  it('MediaGrid is a function in @/lib', () => {
    expect(MediaGridLib).toBeTypeOf('function');
  });

  it('MediaGridItem is a function in @/lib', () => {
    expect(MediaGridItemLib).toBeTypeOf('function');
  });

  it('MediaGrid is a function in @/index', () => {
    expect(MediaGridIdx).toBeTypeOf('function');
  });

  it('MediaGridItem is a function in @/index', () => {
    expect(MediaGridItemIdx).toBeTypeOf('function');
  });

  it('both barrels expose the SAME component identity (single source)', () => {
    expect(MediaGridLib).toBe(MediaGridIdx);
    expect(MediaGridItemLib).toBe(MediaGridItemIdx);
  });
});

/* ================================================================ AC2 */

describe('REA-93 AC2 — data-slot markers for the forward sensor', () => {
  it('grid container carries data-slot="media-grid"', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    expect(container.querySelector('[data-slot="media-grid"]')).toBeTruthy();
  });

  it('each photo item carries data-slot="media-grid-item"', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    const items = container.querySelectorAll('[data-slot="media-grid-item"]');
    expect(items).toHaveLength(PHOTOS.length);
  });

  it('grid container carries the caller-supplied aria-label', () => {
    const { container } = render(
      <MediaGridLib photos={PHOTOS} aria-label="Bridgewater photos" />,
    );
    const grid = container.querySelector('[data-slot="media-grid"]');
    expect(grid?.getAttribute('aria-label')).toBe('Bridgewater photos');
  });

  it('standalone MediaGridItem carries data-slot="media-grid-item"', () => {
    const { container } = render(
      <MediaGridItemLib photo={PHOTOS[0]!} />,
    );
    expect(container.querySelector('[data-slot="media-grid-item"]')).toBeTruthy();
  });
});

/* ================================================================ AC3 */

describe('REA-93 AC3 — graceful states', () => {
  it('loading=true renders skeletons (data-slot="media-grid-skeleton")', () => {
    const { container } = render(<MediaGridLib photos={[]} loading />);
    const skeletons = container.querySelectorAll('[data-slot="media-grid-skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
    // No photo items during loading
    expect(container.querySelectorAll('[data-slot="media-grid-item"]')).toHaveLength(0);
  });

  it('loading=true skeleton count equals columns * 2 (default 3 → 6)', () => {
    const { container } = render(<MediaGridLib photos={[]} loading columns={3} />);
    expect(container.querySelectorAll('[data-slot="media-grid-skeleton"]')).toHaveLength(6);
  });

  it('empty photos (not loading) renders empty-state, not broken grid', () => {
    const { container } = render(<MediaGridLib photos={[]} />);
    // data-empty attribute on the container
    const grid = container.querySelector('[data-slot="media-grid"]');
    expect(grid?.hasAttribute('data-empty')).toBe(true);
    // EmptyState is present
    expect(container.querySelector('[data-slot="empty-state"]')).toBeTruthy();
    // No photo items
    expect(container.querySelectorAll('[data-slot="media-grid-item"]')).toHaveLength(0);
  });

  it('broken src: onError swaps img → fallback div (data-slot="media-grid-fallback")', () => {
    const { container } = render(<MediaGridItemLib photo={PHOTOS[0]!} />);
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(container.querySelector('[data-slot="media-grid-fallback"]')).toBeNull();

    // Fire synthetic error — mirrors what the browser does when a load fails
    fireEvent.error(img!);

    // Img must be unmounted; fallback div must appear
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-slot="media-grid-fallback"]')).toBeTruthy();
  });

  it('broken src fallback: our onError handler never calls console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<MediaGridItemLib photo={PHOTOS[0]!} />);
    const img = container.querySelector('img');
    fireEvent.error(img!);
    // Our React handler (setBroken) must not invoke console.error itself
    expect(spy).not.toHaveBeenCalled();
  });

  it('broken src fallback carries role="img" + aria-label of the original photo', () => {
    const photo = PHOTOS[0]!;
    const { container } = render(<MediaGridItemLib photo={photo} />);
    fireEvent.error(container.querySelector('img')!);
    const fallback = container.querySelector('[data-slot="media-grid-fallback"]');
    expect(fallback?.getAttribute('role')).toBe('img');
    expect(fallback?.getAttribute('aria-label')).toBe(photo.alt);
  });
});

/* ================================================================ AC4 */

describe('REA-93 AC4 — token-only styling (no hardcoded literals)', () => {
  it('grid gap references var(--ds-space-3), not a hardcoded px value', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    const grid = container.querySelector('[data-slot="media-grid"]');
    const cls = grid?.getAttribute('class') ?? '';
    expect(cls).toContain('gap-[var(--ds-space-3)]');
    // No bare px literal in the gap class
    expect(cls).not.toMatch(/gap-\d+px/);
  });

  it('item border-radius references var(--ds-radius), not a hardcoded value', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    const item = container.querySelector('[data-slot="media-grid-item"]');
    const cls = item?.getAttribute('class') ?? '';
    expect(cls).toContain('rounded-[var(--ds-radius)]');
  });

  it('loading skeleton border-radius references var(--ds-radius)', () => {
    const { container } = render(<MediaGridLib photos={[]} loading />);
    const skeleton = container.querySelector('[data-slot="media-grid-skeleton"]');
    const cls = skeleton?.getAttribute('class') ?? '';
    expect(cls).toContain('rounded-[var(--ds-radius)]');
  });

  it('--ds-space-3 resolves to the REAL catalog value (12px) under [data-ds-root]', () => {
    const root = mountDsRoot('light');
    const expected = themedTokens.light['--ds-space-3'];
    expect(expected).toBe('12px');
    expect(resolveVar(root, '--ds-space-3')).toBe(expected);
  });

  it('--ds-radius resolves to the REAL catalog value (10px) under [data-ds-root]', () => {
    const root = mountDsRoot('light');
    const expected = themedTokens.light['--ds-radius'];
    expect(expected).toBe('10px');
    expect(resolveVar(root, '--ds-radius')).toBe(expected);
  });

  it('grid item carries no inline style literals (no hardcoded hex or px)', () => {
    const root = mountDsRoot('light');
    render(<MediaGridLib photos={PHOTOS} />, { container: root });
    const item = root.querySelector<HTMLElement>('[data-slot="media-grid-item"]');
    const inline = item?.getAttribute('style') ?? '';
    expect(inline).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(inline).not.toMatch(/\b\d+px\b/);
  });
});

/* ================================================================ AC6 */

describe('REA-93 AC6 — accessibility', () => {
  it('each img carries the meaningful alt from its MediaPhoto entry', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(PHOTOS.length);
    imgs.forEach((img, i) => {
      expect(img.getAttribute('alt')).toBe(PHOTOS[i]!.alt);
    });
  });

  it('grid region has role="region"', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    expect(container.querySelector('[role="region"][data-slot="media-grid"]')).toBeTruthy();
  });

  it('grid region has the default aria-label when none supplied', () => {
    const { container } = render(<MediaGridLib photos={PHOTOS} />);
    const grid = container.querySelector('[data-slot="media-grid"]');
    expect(grid?.getAttribute('aria-label')).toBe('Property photos');
  });

  it('loading state region is still labeled', () => {
    const { container } = render(
      <MediaGridLib photos={[]} loading aria-label="Loading Bridgewater photos" />,
    );
    const grid = container.querySelector('[data-slot="media-grid"]');
    expect(grid?.getAttribute('aria-label')).toBe('Loading Bridgewater photos');
    expect(grid?.getAttribute('role')).toBe('region');
  });

  it('empty state region preserves aria-label', () => {
    const { container } = render(
      <MediaGridLib photos={[]} aria-label="No photos uploaded yet" />,
    );
    const grid = container.querySelector('[data-slot="media-grid"]');
    expect(grid?.getAttribute('aria-label')).toBe('No photos uploaded yet');
  });
});
