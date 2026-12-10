import type { CSSProperties } from 'react';
import { useDsTheme } from '@/theme/DesignSystemThemeProvider';
import { themedTokens, type ThemedTokenName } from '@/tokens';
import { cn } from '@/lib/utils';

/**
 * Gallery-only: a color chip backed by a DS token, showing the token name and
 * its value for the active theme. The value is resolved deterministically from
 * the token catalog keyed by the active theme (the same catalog ds-tokens.css
 * mirrors), so it stays in lockstep with the rendered theme.
 *
 * ESCAPE HATCH: the chip must paint an ARBITRARY token's literal color. There is
 * no static utility for "whatever --ds-* this row points at", so we bind the
 * token reference to a `--swatch` CSS custom property and consume it via the
 * `bg-(--swatch)` arbitrary-property utility. This is the one sanctioned inline
 * style (dynamic runtime value → CSS var), never a literal design value.
 */
export function Swatch({
  token,
  label,
  shape = 'square',
}: {
  token: ThemedTokenName;
  label?: string;
  shape?: 'square' | 'bar';
}) {
  const { theme } = useDsTheme();
  const resolved = themedTokens[theme][token];
  const swatchVar = { '--swatch': `var(${token})` } as CSSProperties;

  return (
    <div data-swatch={token} className="flex flex-col gap-2">
      <div
        aria-hidden="true"
        className={cn(
          'rounded-[var(--ds-radius)] border border-[var(--ds-border)] bg-(--swatch) shadow-[var(--ds-shadow-1)]',
          shape === 'bar' ? 'h-7' : 'h-14',
        )}
        // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: binds an arbitrary runtime token color, not a literal design value
        style={swatchVar}
      />
      <div className="flex flex-col gap-0.5">
        <span className="text-[length:var(--ds-text-sm)] font-semibold text-[var(--ds-text)]">
          {label ?? token}
        </span>
        <code className="font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
          {resolved}
        </code>
      </div>
    </div>
  );
}
