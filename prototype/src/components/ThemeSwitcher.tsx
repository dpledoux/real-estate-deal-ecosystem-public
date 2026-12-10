import { Monitor, Sun, Moon } from 'lucide-react';
import { Button } from '@rede/design-system';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';

/**
 * ThemeSwitcher — a single cycling control over the DS theme preference.
 *
 * Built on the DS `Button` primitive (the single source of visual truth) — it
 * is intentionally imported from `@rede/design-system`, NOT the prototype's
 * local shadow `@/components/ui/button`, so this control inherits DS tokens and
 * cannot drift. The icon is keyed off the current `preference`; one click
 * advances System → Light → Dark → System via `cyclePreference`.
 *
 * Accessibility: the `aria-label` always describes the NEXT state the click
 * will produce, so a screen-reader user knows what activating the control does.
 */

// Per-preference presentation: which icon to show + a human label for the
// current preference. No magic strings scattered in JSX — one exhaustive map.
const PREFERENCE_PRESENTATION = {
  system: { Icon: Monitor, label: 'System' },
  light: { Icon: Sun, label: 'Light' },
  dark: { Icon: Moon, label: 'Dark' },
} as const satisfies Record<
  ThemePreference,
  { Icon: typeof Monitor; label: string }
>;

// The cycle order, mirroring ThemeContext.cyclePreference. Used only to derive
// the aria-label's "next" state for assistive tech.
const NEXT_PREFERENCE: Record<ThemePreference, ThemePreference> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};

export function ThemeSwitcher() {
  const { preference, cyclePreference } = useTheme();

  const { Icon, label } = PREFERENCE_PRESENTATION[preference];
  const nextLabel = PREFERENCE_PRESENTATION[NEXT_PREFERENCE[preference]].label;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={cyclePreference}
      aria-label={`Theme: ${label}. Switch to ${nextLabel} theme.`}
    >
      <Icon aria-hidden />
      <span>{label}</span>
    </Button>
  );
}
