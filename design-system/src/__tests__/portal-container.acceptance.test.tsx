// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { useState, type ReactNode } from 'react';
import {
  cleanup,
  render,
  waitFor,
} from '@testing-library/react';
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';

import { GalleryShell } from '@/GalleryShell';
import { Overview } from '@/pages/Overview';
import {
  PortalContainerProvider,
  usePortalContainer,
} from '@/theme/PortalContainerContext';
import { DS_ROUTE_BASE } from '@/routes';

/**
 * REA-20 acceptance — proves floating Radix surfaces portal inside the themed
 * `[data-ds-root]` scope, from the OUTSIDE, the way GalleryShell wires it.
 *
 *   AC1: a mounted provider over a real `[data-ds-root]` supplies that element
 *        to descendants via usePortalContainer() (returns the node, not null);
 *        the real GalleryShell wires the captured root into the provider.
 *   AC2: covered by portal-container.test.tsx (no-provider → body fallback).
 *   AC3: covered by portal-container.test.tsx (Select content inside root).
 *   AC4/AC5/AC6: INCONCLUSIVE in jsdom — jsdom does not evaluate imported CSS,
 *        so opaque computed background-color cannot be asserted here. Needs
 *        Playwright browser-level e2e.
 *   AC7: GalleryShell writes `data-theme` onto `[data-ds-root]` ONLY; <html>
 *        (document.documentElement) never gains a `data-theme` attribute.
 *
 * Native DOM assertions only (no jest-dom). Radix polyfills + memory-router
 * harness mirror the other acceptance specs.
 */

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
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

/** Memory router mounting the real GalleryShell (the production wiring). */
function renderShell(initialPath: string = DS_ROUTE_BASE) {
  const rootRoute = createRootRoute({ component: GalleryShell });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_BASE,
    component: Overview,
  });
  const routeTree = rootRoute.addChildren([indexRoute]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(<RouterProvider router={router} />);
}

/**
 * Harness mirroring GalleryRoot: a real `[data-ds-root]` div whose node is
 * captured via callback ref → state and supplied to the provider. A probe
 * descendant reports what usePortalContainer() resolves to.
 */
function PortalProbe({
  onResolve,
}: {
  onResolve: (el: HTMLElement | null) => void;
}) {
  const container = usePortalContainer();
  onResolve(container);
  return null;
}

function DsRootHarness({ children }: { children: ReactNode }) {
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  return (
    <div data-ds-root data-theme="light" ref={setRootEl}>
      <PortalContainerProvider value={rootEl}>
        {children}
      </PortalContainerProvider>
    </div>
  );
}

/* ===================================================== AC1: provider supplies root */

describe('REA-20 AC1 — PortalContainerProvider supplies [data-ds-root]', () => {
  it('usePortalContainer() inside the provider returns the [data-ds-root] element (not null)', async () => {
    let resolved: HTMLElement | null | undefined;
    render(
      <DsRootHarness>
        <PortalProbe onResolve={(el) => (resolved = el)} />
      </DsRootHarness>,
    );

    const dsRoot = document.querySelector<HTMLElement>('[data-ds-root]');
    expect(dsRoot).not.toBeNull();

    // The callback-ref→state pattern resolves the node on the second render.
    await waitFor(() => {
      expect(resolved).not.toBeNull();
      expect(resolved).not.toBeUndefined();
    });

    expect(resolved).toBe(dsRoot);
    expect(resolved!.hasAttribute('data-ds-root')).toBe(true);
  });

  it('the real GalleryShell captures its themed root and supplies it as the portal container', async () => {
    let resolved: HTMLElement | null | undefined;
    const rootRoute = createRootRoute({ component: GalleryShell });
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: DS_ROUTE_BASE,
      component: () => <PortalProbe onResolve={(el) => (resolved = el)} />,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([indexRoute]),
      history: createMemoryHistory({ initialEntries: [DS_ROUTE_BASE] }),
    });
    render(<RouterProvider router={router} />);

    const dsRoot = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-ds-root]');
      expect(el).not.toBeNull();
      return el!;
    });

    await waitFor(() => {
      expect(resolved).toBe(dsRoot);
    });
    expect(resolved!.hasAttribute('data-ds-root')).toBe(true);
  });
});

/* ===================================================== AC7: no token leak to <html> */

describe('REA-20 AC7 — theme tokens stay scoped to [data-ds-root]', () => {
  it('GalleryShell sets data-theme on [data-ds-root] and never on <html>', async () => {
    renderShell();

    const root = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-ds-root]');
      expect(el).not.toBeNull();
      return el!;
    });

    // Theme is scoped to the DS root...
    expect(root.getAttribute('data-theme')).toBe('light');
    // ...and the global <html> never gains a data-theme attribute.
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('the harness [data-ds-root] carries the theme while <html> stays clean', () => {
    render(
      <DsRootHarness>
        <span>scoped</span>
      </DsRootHarness>,
    );
    const root = document.querySelector<HTMLElement>('[data-ds-root]')!;
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});

/* =============================== AC4/AC5/AC6: documented INCONCLUSIVE in jsdom */

describe('REA-20 AC4/AC5/AC6 — opaque computed surfaces (jsdom limitation)', () => {
  it.skip(
    'CANNOT-TEST-CLEANLY in jsdom: opaque computed background-color (alpha=1) ' +
      'for Select/Combobox/Dropdown/Popover/Dialog/Sheet/Tooltip requires a ' +
      'real CSS engine. jsdom does not evaluate imported stylesheets, so ' +
      'getComputedStyle returns empty for token-driven colors. Prove via ' +
      'Playwright browser-level e2e.',
    () => {},
  );
});
