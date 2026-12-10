// @vitest-environment jsdom
/**
 * ThemeSwitcher unit + DS-conformance tests (REA-35).
 *
 * Covers:
 *  - Renders the DS `Button` primitive (data-slot + data-variant="outline").
 *  - Clicking cycles System → Light → Dark → System (three clicks = round trip).
 *  - localStorage['rede:theme'] is written on each click.
 *  - After remount, preference is restored from localStorage.
 *  - No hardcoded px/hex literals leak into the control's inline styles.
 *  - GAMING GUARD: the Button resolves to @rede/design-system (the real DS),
 *    NOT the prototype's local shadow `@/components/ui/button`. Proven at
 *    runtime: the rendered Button carries the DS-only class signature
 *    (`ring-ring/50`) and NOT the shadow's `var(--color-border)_50%` ring.
 *    (These two class strings are the byte-level discriminator between the DS
 *    button.tsx and the prototype shadow button.tsx — see both sources.)
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@/context/ThemeContext';
import { ThemeSwitcher } from './ThemeSwitcher';

const STORAGE_KEY = 'rede:theme';

function renderSwitcher() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
}

function getButton(): HTMLButtonElement {
  return screen.getByRole('button') as HTMLButtonElement;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('ThemeSwitcher — DS primitive usage', () => {
  it('renders the DS Button primitive (data-slot="button", outline variant, sm size)', () => {
    renderSwitcher();
    const btn = getButton();
    expect(btn.getAttribute('data-slot')).toBe('button');
    expect(btn.getAttribute('data-variant')).toBe('outline');
    expect(btn.getAttribute('data-size')).toBe('sm');
  });

  it('GAMING GUARD: rendered Button carries the DS class signature, not the shadow signature', () => {
    renderSwitcher();
    const btn = getButton();
    // DS button.tsx emits `focus-visible:ring-ring/50` (Tailwind theme color).
    expect(btn.className).toContain('ring-ring/50');
    // The prototype shadow emits a var()-literal ring — must be absent here.
    expect(btn.className).not.toContain('var(--color-border)_50%');
  });
});

describe('ThemeSwitcher — cycling behavior', () => {
  it('cycles System → Light → Dark → System on successive clicks', () => {
    renderSwitcher();
    const btn = getButton();

    // Default preference is 'system'.
    expect(btn.getAttribute('aria-label')).toMatch(/theme: system/i);

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toMatch(/theme: light/i);

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toMatch(/theme: dark/i);

    fireEvent.click(btn);
    // Three clicks returns to the start.
    expect(btn.getAttribute('aria-label')).toMatch(/theme: system/i);
  });

  it('aria-label always describes the NEXT state the click produces', () => {
    renderSwitcher();
    const btn = getButton();
    // system → next is light
    expect(btn.getAttribute('aria-label')).toMatch(/switch to light theme/i);
    fireEvent.click(btn);
    // light → next is dark
    expect(btn.getAttribute('aria-label')).toMatch(/switch to dark theme/i);
    fireEvent.click(btn);
    // dark → next is system
    expect(btn.getAttribute('aria-label')).toMatch(/switch to system theme/i);
  });

  it('writes localStorage["rede:theme"] on each click', () => {
    renderSwitcher();
    const btn = getButton();

    fireEvent.click(btn);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');

    fireEvent.click(btn);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('dark');

    fireEvent.click(btn);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('system');
  });
});

describe('ThemeSwitcher — persistence across remount', () => {
  it('restores preference from localStorage after remount', () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    renderSwitcher();
    const btn = getButton();
    // The stored 'dark' preference is reflected on mount, no clicks needed.
    expect(btn.getAttribute('aria-label')).toMatch(/theme: dark/i);
  });
});

describe('ThemeSwitcher — DS conformance (no hardcoded literals)', () => {
  it('has no inline style with a hardcoded px or hex literal', () => {
    renderSwitcher();
    const btn = getButton();
    const inline = btn.getAttribute('style') ?? '';
    // The control sets no inline styles at all — all visuals come from DS classes.
    expect(inline).not.toMatch(/\b\d+px\b/);
    expect(inline).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('Button has a class-driven box model (no inline width/height/padding px)', () => {
    renderSwitcher();
    const btn = getButton();
    // size="sm" sets h-8/px-3 via DS classes; the control must not pin a px box
    // model inline. (Computed-style token conformance is the e2e step.)
    expect(btn.style.height).not.toMatch(/\d+px/);
    expect(btn.style.width).not.toMatch(/\d+px/);
    expect(btn.style.padding).not.toMatch(/\d+px/);
  });
});
