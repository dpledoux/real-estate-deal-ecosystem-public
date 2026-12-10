import { createContext, useContext, type ReactNode } from 'react';

/**
 * Supplies the themed `[data-ds-root]` element as the portal container for
 * floating Radix surfaces (Select, Popover, Dropdown, Tooltip, Dialog, Sheet).
 *
 * Rendering portaled content inside `[data-ds-root]` keeps DS tokens
 * (`bg-popover`, `bg-background`, `bg-foreground`) in scope so panels resolve
 * to opaque themed surfaces instead of bleeding through transparent ones.
 *
 * When no provider is mounted (e.g. unit tests), the hook returns `null` and
 * primitives pass `container={undefined}` so Radix falls back to
 * `document.body`.
 */
const PortalContainerContext = createContext<HTMLElement | null>(null);

export function PortalContainerProvider({
  value,
  children,
}: {
  value: HTMLElement | null;
  children: ReactNode;
}) {
  return (
    <PortalContainerContext.Provider value={value}>
      {children}
    </PortalContainerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- hook colocated with its provider by design
export function usePortalContainer(): HTMLElement | null {
  return useContext(PortalContainerContext);
}
