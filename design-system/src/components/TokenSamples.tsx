import type { CSSProperties } from 'react';

/**
 * Gallery-only token sample helpers shared by Foundations and the Style Guide
 * (Overview). Each binds an ARBITRARY runtime token name to a CSS custom
 * property — the one sanctioned inline-style bridge — and renders a labelled
 * visual proof for that token under the active theme.
 */

/** A spacing bar whose width is the arbitrary runtime token. */
export function SpacingSample({ token }: { token: string }) {
  const widthVar = { '--sample-w': `var(${token})` } as CSSProperties;
  return (
    <div data-spacing-sample={token} className="flex items-center gap-4">
      <div
        aria-hidden="true"
        className="h-3 w-(--sample-w) rounded-[var(--ds-radius-xs)] bg-[var(--ds-accent)]"
        // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: arbitrary spacing token width, not a literal value
        style={widthVar}
      />
      <code className="font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {token}
      </code>
    </div>
  );
}

/** A surface demonstrating an arbitrary elevation token. */
export function ElevationSample({ token }: { token: string }) {
  const shadowVar = { '--sample-shadow': `var(${token})` } as CSSProperties;
  return (
    <div
      data-elevation-sample={token}
      className="flex h-[88px] items-end rounded-[var(--ds-radius)] bg-[var(--ds-surface)] p-3 shadow-(--sample-shadow)"
      // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: arbitrary elevation token, not a literal value
      style={shadowVar}
    >
      <code className="font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {token}
      </code>
    </div>
  );
}
