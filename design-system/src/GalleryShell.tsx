import { useCallback, useState } from 'react';
import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { Moon, Sun } from 'lucide-react';
import {
  DesignSystemThemeProvider,
  useDsTheme,
} from '@/theme/DesignSystemThemeProvider';
import { PortalContainerProvider } from '@/theme/PortalContainerContext';
import { DS_NAV } from '@/routes';
import { Button } from '@/ui/button';
import { NavItem } from '@/ui/nav-item';
import { Separator } from '@/ui/separator';
import '@/styles/ds-tokens.css';

/**
 * Root shell for the design-system gallery.
 *
 * ISOLATION CONTRACT: the ONLY place `data-theme` is set is the
 * `[data-ds-root]` wrapper div below. `<html>` is never touched.
 *
 * STYLING: every value comes from Tailwind utilities mapped to DS tokens — no
 * inline styles. The spacing utilities (p-*, gap-*, px-*) resolve because
 * ds-tokens.css declares `--spacing` in a real `@theme` block.
 */
export function GalleryShell() {
  return (
    <DesignSystemThemeProvider initialTheme="light">
      <GalleryRoot />
    </DesignSystemThemeProvider>
  );
}

function GalleryRoot() {
  const { theme } = useDsTheme();
  // Capture the themed root node so floating surfaces portal inside the
  // `[data-ds-root]` scope where DS tokens resolve (AC1). A callback ref into
  // state re-renders once the node mounts so the provider receives it.
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  const rootRef = useCallback((node: HTMLElement | null) => {
    setRootEl(node);
  }, []);

  return (
    <div
      ref={rootRef}
      data-ds-root
      data-theme={theme}
      className="grid h-full min-h-dvh grid-cols-1 items-start overflow-auto bg-background font-sans text-[length:var(--ds-text-base)] text-foreground md:grid-cols-[248px_1fr]"
    >
      <PortalContainerProvider value={rootEl}>
        <SideNav />
        <main className="w-full max-w-[1080px] px-6 py-8 md:px-16 md:py-12">
          <Outlet />
        </main>
      </PortalContainerProvider>
    </div>
  );
}

function SideNav() {
  const { theme, toggleTheme } = useDsTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Design system sections"
      className="top-0 z-10 flex flex-col gap-6 border-b border-[var(--ds-border)] bg-card px-6 py-6 md:sticky md:h-dvh md:border-r md:border-b-0 md:py-8"
    >
      <div className="flex flex-col gap-1">
        <span className="font-serif text-[length:var(--ds-text-xl)] font-semibold tracking-[var(--ds-tracking-snug)]">
          Deal Hub
        </span>
        <span className="text-[length:var(--ds-text-xs)] tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
          Design System
        </span>
      </div>

      <Separator />

      <ul className="flex list-none flex-row flex-wrap gap-0.5 md:flex-col">
        {DS_NAV.map((item) => {
          const active = item.exact
            ? pathname === item.to
            : pathname.startsWith(item.to);
          return (
            <li key={item.to}>
              <NavItem asChild active={active}>
                <Link to={item.to}>{item.label}</Link>
              </NavItem>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? <Moon /> : <Sun />}
          {theme === 'light' ? 'Dark' : 'Light'}
        </Button>
      </div>
    </nav>
  );
}
