// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { useState, type ReactNode } from 'react';
import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';

import {
  PortalContainerProvider,
  usePortalContainer,
} from '@/theme/PortalContainerContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/ui/select';

// Radix Select's item-aligned position calls scrollIntoView, which jsdom lacks.
beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

afterEach(cleanup);

/**
 * Harness mirroring the GalleryShell nesting: a real `[data-ds-root]` div whose
 * node is captured via callback ref → state and supplied to the provider, so
 * descendant portals resolve to that scope.
 *
 * NOTE (jsdom caveat): jsdom doesn't evaluate imported CSS, so the opaque
 * computed-background assertions (AC4/AC5/AC6) can't be proven here. DOM
 * containment inside `[data-ds-root]` is the proxy; true computed-color proof
 * lives in verify-ui (Playwright).
 */
function DsRootHarness({ children }: { children: ReactNode }) {
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  return (
    <div data-ds-root ref={setRootEl}>
      <PortalContainerProvider value={rootEl}>
        {children}
      </PortalContainerProvider>
    </div>
  );
}

function TestSelect() {
  return (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder="Pick one" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="a">Option A</SelectItem>
        <SelectItem value="b">Option B</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe('portal container scoping', () => {
  it('AC3: portals Select content inside [data-ds-root] when a provider is mounted', async () => {
    render(
      <DsRootHarness>
        <TestSelect />
      </DsRootHarness>,
    );

    fireEvent.click(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(
        document.querySelector('[data-slot="select-content"]'),
      ).not.toBeNull();
    });

    const dsRoot = document.querySelector('[data-ds-root]');
    const content = document.querySelector('[data-slot="select-content"]');
    expect(dsRoot).not.toBeNull();
    expect(content).not.toBeNull();
    expect(dsRoot!.contains(content)).toBe(true);
  });

  it('AC2: falls back to document.body (no [data-ds-root]) when no provider is mounted', async () => {
    render(<TestSelect />);

    fireEvent.click(screen.getByRole('combobox'));

    await waitFor(() => {
      expect(
        document.querySelector('[data-slot="select-content"]'),
      ).not.toBeNull();
    });

    const content = document.querySelector('[data-slot="select-content"]');
    expect(content).not.toBeNull();
    // No themed root exists, so content cannot be scoped inside one.
    expect(content!.closest('[data-ds-root]')).toBeNull();
  });

  it('hook: usePortalContainer() returns null with no provider and does not throw', () => {
    const { result } = renderHook(() => usePortalContainer());
    expect(result.current).toBeNull();
  });
});
