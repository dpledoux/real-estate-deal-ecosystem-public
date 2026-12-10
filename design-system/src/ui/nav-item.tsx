import * as React from 'react';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

export interface NavItemProps extends React.ComponentProps<'a'> {
  /** Renders the active (selected) treatment. */
  active?: boolean;
  /** Optional leading icon. */
  icon?: React.ReactNode;
  /** Render as a child element (e.g. a router Link) via Radix Slot. */
  asChild?: boolean;
}

/**
 * Sidebar / vertical navigation link. Extracted from the gallery SideNav so the
 * pattern lives in the primitive layer. Renders a plain `<a>` by default; pass
 * `asChild` to compose with a router Link without coupling the primitive to any
 * router. RTL-safe via logical spacing utilities.
 */
function NavItem({
  active = false,
  icon,
  asChild = false,
  className,
  children,
  ...props
}: NavItemProps) {
  const Comp = asChild ? Slot.Root : 'a';

  const inner = (
    <>
      {icon != null && (
        <span
          data-slot="nav-item-icon"
          aria-hidden="true"
          className="flex shrink-0 items-center [&_svg]:size-4"
        >
          {icon}
        </span>
      )}
      {children}
    </>
  );

  return (
    <Comp
      data-slot="nav-item"
      data-active={active || undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2 rounded-md px-3 py-2 text-sm no-underline transition-colors outline-none',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        active
          ? 'bg-accent font-semibold text-accent-foreground'
          : 'font-medium text-muted-foreground hover:bg-accent/50 hover:text-foreground',
        className,
      )}
      {...props}
    >
      {asChild ? children : inner}
    </Comp>
  );
}

export { NavItem };
