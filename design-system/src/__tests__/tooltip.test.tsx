// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/ui/tooltip';

/**
 * REA-22 — TooltipContent is bounded to max-w-xs so long text wraps inside the
 * bound instead of crowding neighbors, while short text stays content-sized via
 * w-fit. Override-via-className must still win through tailwind-merge.
 *
 * Native classList assertions only (no jest-dom). Radix pointer/observer
 * polyfills mirror portal-container.acceptance.test.tsx.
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
});

function renderTooltip(contentClassName?: string) {
  return render(
    <TooltipProvider>
      <Tooltip defaultOpen>
        <TooltipTrigger>Trigger</TooltipTrigger>
        <TooltipContent className={contentClassName}>
          Tooltip body text
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>,
  );
}

describe('REA-22 — TooltipContent max-width bound', () => {
  it('AC1 — carries max-w-xs while keeping px-3 py-1.5 text-xs', () => {
    renderTooltip();
    const content = document.querySelector<HTMLElement>(
      '[data-slot="tooltip-content"]',
    );
    expect(content).not.toBeNull();
    expect(content!.classList.contains('max-w-xs')).toBe(true);
    expect(content!.classList.contains('px-3')).toBe(true);
    expect(content!.classList.contains('py-1.5')).toBe(true);
    expect(content!.classList.contains('text-xs')).toBe(true);
  });

  it('AC3 — keeps w-fit so short text shrinks to content', () => {
    renderTooltip();
    const content = document.querySelector<HTMLElement>(
      '[data-slot="tooltip-content"]',
    );
    expect(content).not.toBeNull();
    expect(content!.classList.contains('w-fit')).toBe(true);
  });

  it('override sanity — className max-w-md wins; max-w-xs is dropped by tailwind-merge', () => {
    renderTooltip('max-w-md');
    const content = document.querySelector<HTMLElement>(
      '[data-slot="tooltip-content"]',
    );
    expect(content).not.toBeNull();
    expect(content!.classList.contains('max-w-md')).toBe(true);
    expect(content!.classList.contains('max-w-xs')).toBe(false);
  });

  it('renders the tooltip body content', () => {
    renderTooltip();
    expect(screen.getAllByText('Tooltip body text').length).toBeGreaterThan(0);
  });
});
