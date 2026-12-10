import { themedTokens, type DsTheme } from '@/tokens';

/**
 * Test helper. jsdom does NOT evaluate CSS from imported stylesheets, so to
 * verify the token catalog resolves under a `[data-ds-root]` node we build the
 * node and apply the catalog values inline FROM tokens.ts (the single source of
 * truth that ds-tokens.css mirrors). This proves every catalog key produces a
 * resolvable CSS var per theme.
 */
export function mountDsRoot(theme: DsTheme): HTMLDivElement {
  const root = document.createElement('div');
  root.setAttribute('data-ds-root', '');
  root.setAttribute('data-theme', theme);
  for (const [name, value] of Object.entries(themedTokens[theme])) {
    root.style.setProperty(name, value);
  }
  document.body.appendChild(root);
  return root;
}

export function resolveVar(node: Element, token: string): string {
  return getComputedStyle(node).getPropertyValue(token).trim();
}
