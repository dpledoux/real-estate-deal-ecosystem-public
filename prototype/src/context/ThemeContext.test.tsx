// @vitest-environment jsdom
/**
 * ThemeContext unit tests (REA-35).
 *
 * Covers the REA-35 fix + the live-update + guard invariants:
 *  - document.documentElement carries NO `data-theme` after mount (the fix:
 *    DS tokens are scoped to `[data-ds-root][data-theme]`, not <html>/:root).
 *  - With preference === 'system', dispatching a matchMedia `change` event
 *    flips `resolved` live (no remount needed).
 *  - useTheme() outside a ThemeProvider throws.
 *  - cyclePreference advances system → light → dark → system and persists.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from './ThemeContext';

const STORAGE_KEY = 'rede:theme';

// ── Controllable matchMedia mock ─────────────────────────────────────────────
// Lets a test flip the system color scheme and dispatch a `change` event the
// way a real OS theme switch would, exercising the live-update listener.

interface MockMql {
  matches: boolean;
  media: string;
  addEventListener: (type: string, cb: (e: MediaQueryListEvent) => void) => void;
  removeEventListener: (type: string, cb: (e: MediaQueryListEvent) => void) => void;
  dispatch: (matches: boolean) => void;
}

function installMatchMedia(initialMatches: boolean): MockMql {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql: MockMql = {
    matches: initialMatches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_type, cb) => listeners.add(cb),
    removeEventListener: (_type, cb) => listeners.delete(cb),
    dispatch: (matches: boolean) => {
      mql.matches = matches;
      for (const cb of listeners) {
        cb({ matches } as MediaQueryListEvent);
      }
    },
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      mql.media = query;
      return mql as unknown as MediaQueryList;
    }),
  );
  return mql;
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

// Probe component that surfaces resolved/preference into the DOM for assertions.
function ThemeProbe() {
  const { resolved, preference } = useTheme();
  return (
    <span data-testid="probe" data-resolved={resolved} data-preference={preference} />
  );
}

describe('ThemeContext — REA-35 fix: no <html> data-theme', () => {
  it('does NOT write data-theme to document.documentElement after mount', () => {
    installMatchMedia(true); // system = dark
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    // The fix: <html> stays clean; theme is scoped to data-ds-root wrappers.
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});

describe('ThemeContext — live system-theme update', () => {
  it('flips resolved when matchMedia change fires while preference === "system"', () => {
    const mql = installMatchMedia(false); // system starts light
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    const probe = screen.getByTestId('probe');
    expect(probe.getAttribute('data-preference')).toBe('system');
    expect(probe.getAttribute('data-resolved')).toBe('light');

    // OS switches to dark — listener should flip resolved with no remount.
    act(() => {
      mql.dispatch(true);
    });
    expect(probe.getAttribute('data-resolved')).toBe('dark');
  });

  it('does not let system changes override an explicit preference', () => {
    const mql = installMatchMedia(false);
    window.localStorage.setItem(STORAGE_KEY, 'light');
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    const probe = screen.getByTestId('probe');
    expect(probe.getAttribute('data-preference')).toBe('light');
    expect(probe.getAttribute('data-resolved')).toBe('light');

    // System flips to dark, but explicit 'light' preference wins.
    act(() => {
      mql.dispatch(true);
    });
    expect(probe.getAttribute('data-resolved')).toBe('light');
  });
});

describe('ThemeContext — cyclePreference', () => {
  it('advances system → light → dark → system and persists each step', () => {
    installMatchMedia(true);
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
    });

    expect(result.current.preference).toBe('system');

    act(() => result.current.cyclePreference());
    expect(result.current.preference).toBe('light');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');

    act(() => result.current.cyclePreference());
    expect(result.current.preference).toBe('dark');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('dark');

    act(() => result.current.cyclePreference());
    expect(result.current.preference).toBe('system');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('system');
  });
});

describe('ThemeContext — guard', () => {
  it('useTheme() throws when used outside a ThemeProvider', () => {
    // Silence the expected React error boundary console noise.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      /useTheme must be used within a ThemeProvider/,
    );
    spy.mockRestore();
  });
});
