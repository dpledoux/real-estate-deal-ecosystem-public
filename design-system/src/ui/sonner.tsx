import type { CSSProperties } from 'react';
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { useDsTheme } from '@/theme/DesignSystemThemeProvider';

/**
 * Sonner Toaster wired to the LOCAL design-system theme.
 *
 * Sonner portals its toasts OUTSIDE the `[data-ds-root]` wrapper, so the DS
 * tokens scoped to that node do not cascade in. We therefore (a) forward the
 * active gallery theme via `theme={theme}` from `useDsTheme()` and (b) pin the
 * toast surface CSS vars to DS tokens so toasts stay legible in both themes.
 */
function Toaster({ ...props }: ToasterProps) {
  const { theme } = useDsTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: Sonner portals outside [data-ds-root], so bind toast surface to DS tokens
      style={
        {
          '--normal-bg': 'var(--ds-surface)',
          '--normal-text': 'var(--ds-text)',
          '--normal-border': 'var(--ds-border)',
          '--border-radius': 'var(--ds-radius)',
        } as CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
