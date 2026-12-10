// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { GalleryShell } from '@/GalleryShell';
import { Overview } from '@/pages/Overview';
import { Foundations } from '@/pages/Foundations';
import { DS_ROUTE_BASE, DS_ROUTE_FOUNDATIONS } from '@/routes';
import { themedTokens, type DsTheme } from '@/tokens';
import { mountDsRoot, resolveVar } from './helpers';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
});

/** Build a memory router mounting the gallery at the given path. */
function renderDsAt(initialPath: string) {
  const rootRoute = createRootRoute({ component: GalleryShell });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_BASE,
    component: Overview,
  });
  const foundationsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/foundations',
    component: Foundations,
  });
  const routeTree = rootRoute.addChildren([indexRoute, foundationsRoute]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(<RouterProvider router={router} />);
}

const THEMES: readonly DsTheme[] = ['light', 'dark'];

describe('REA-5 — gallery mounts (test 1)', () => {
  it('mounts Overview without error', async () => {
    renderDsAt(DS_ROUTE_BASE);
    await waitFor(() =>
      expect(screen.getByText('A refined foundation')).toBeTruthy(),
    );
  });

  it('mounts Foundations without error', async () => {
    renderDsAt(DS_ROUTE_FOUNDATIONS);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Foundations' }),
      ).toBeTruthy(),
    );
  });
});

describe('REA-5 — token catalog resolves in both themes (test 2)', () => {
  it.each(THEMES)(
    'every tokens.ts key resolves under [data-ds-root] (%s)',
    (theme) => {
      const root = mountDsRoot(theme);
      expect(root.getAttribute('data-ds-root')).not.toBeNull();
      const keys = Object.keys(themedTokens[theme]);
      expect(keys.length).toBeGreaterThan(0);
      for (const token of keys) {
        const value = resolveVar(root, token);
        expect(value, `${token} should resolve in ${theme}`).not.toBe('');
      }
    },
  );
});

describe('REA-5 — theme toggle flips ds-root, not <html> (tests 3 + 5)', () => {
  it('toggling flips data-theme on the ds-root wrapper and changes a rendered token value', async () => {
    const before = document.documentElement.dataset.theme;
    renderDsAt(DS_ROUTE_FOUNDATIONS);

    const root = await waitFor(() => {
      const el = document.querySelector('[data-ds-root]');
      if (el === null) throw new Error('no ds-root');
      return el as HTMLElement;
    });
    expect(root.getAttribute('data-theme')).toBe('light');

    const bgSwatch = await waitFor(() => {
      const el = document.querySelector('[data-swatch="--ds-bg"]');
      if (el === null) throw new Error('no --ds-bg swatch');
      return el as HTMLElement;
    });
    const lightValue = bgSwatch.textContent ?? '';
    expect(lightValue).toContain(themedTokens.light['--ds-bg']);

    const toggle = screen.getByRole('button', {
      name: /switch to dark theme/i,
    });
    toggle.click();

    await waitFor(() => expect(root.getAttribute('data-theme')).toBe('dark'));

    await waitFor(() =>
      expect(bgSwatch.textContent ?? '').toContain(
        themedTokens.dark['--ds-bg'],
      ),
    );
    expect(themedTokens.light['--ds-bg']).not.toBe(themedTokens.dark['--ds-bg']);

    // Isolation: <html> dataset.theme was never mutated by the gallery.
    expect(document.documentElement.dataset.theme).toBe(before);
  });
});
