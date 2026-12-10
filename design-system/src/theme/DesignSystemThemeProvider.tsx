import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DsTheme } from '@/tokens';

/**
 * LOCAL theme provider for the design-system gallery.
 *
 * ISOLATION CONTRACT: this provider never touches `<html>`, the app's
 * ThemeContext, or localStorage. It holds the active theme in React state;
 * the GalleryShell reads it and writes `data-theme` onto the
 * `[data-ds-root]` wrapper div ONLY.
 */
export interface DsThemeContextValue {
  theme: DsTheme;
  setTheme: (next: DsTheme) => void;
  toggleTheme: () => void;
}

const DsThemeContext = createContext<DsThemeContextValue | undefined>(
  undefined,
);

export function DesignSystemThemeProvider({
  children,
  initialTheme = 'light',
}: {
  children: ReactNode;
  initialTheme?: DsTheme;
}) {
  const [theme, setTheme] = useState<DsTheme>(initialTheme);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const value = useMemo<DsThemeContextValue>(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, toggleTheme],
  );

  return (
    <DsThemeContext.Provider value={value}>{children}</DsThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- hook colocated with its provider by design
export function useDsTheme(): DsThemeContextValue {
  const ctx = useContext(DsThemeContext);
  if (ctx === undefined) {
    throw new Error(
      'useDsTheme must be used within a DesignSystemThemeProvider',
    );
  }
  return ctx;
}
