import { useDsTheme } from '@/theme/DesignSystemThemeProvider';
import { themedTokens, type TokenName } from '@/tokens';

/**
 * Gallery-only: renders a token name + its value for the active theme, resolved
 * deterministically from the token catalog (the same catalog ds-tokens.css
 * mirrors) so it tracks the rendered theme exactly.
 */
export function TokenRow({ token }: { token: TokenName }) {
  const { theme } = useDsTheme();
  const resolved = themedTokens[theme][token];

  return (
    <div
      data-token-row={token}
      className="flex items-baseline justify-between gap-4 border-b border-[var(--ds-border-soft)] py-2"
    >
      <code className="font-mono text-[length:var(--ds-text-sm)] text-[var(--ds-text)]">
        {token}
      </code>
      <code className="text-right font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {resolved}
      </code>
    </div>
  );
}
