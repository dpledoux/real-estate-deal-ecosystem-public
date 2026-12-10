/**
 * WCAG contrast helpers (REA-11) — framework-free, node built-ins only.
 *
 * Used by contrast.test.ts to assert AA thresholds against the hex color tokens
 * declared in styles/ds-tokens.css. Deliberately imports NOTHING (no npm
 * packages, no color libraries) so the assertion stays auditable and the test
 * has zero supply-chain surface.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/**
 * Parse a `#rgb` or `#rrggbb` hex string into 8-bit RGB channels.
 * Throws on anything else (e.g. rgba(), var(), oklch(), malformed length).
 */
export function hexToRgb(hex: string): Rgb {
  const raw = hex.trim().replace(/^#/, '');

  let normalized: string;
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    // Expand shorthand #rgb → #rrggbb
    normalized = raw
      .split('')
      .map((c) => c + c)
      .join('');
  } else if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    normalized = raw;
  } else {
    throw new Error(`hexToRgb: not a #rgb or #rrggbb hex color: "${hex}"`);
  }

  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

/**
 * WCAG 2.x relative luminance. Channels arrive in [0, 255]; normalise to [0, 1]
 * then apply the sRGB linearisation and the luminance weights.
 */
export function relativeLuminance({ r, g, b }: Rgb): number {
  const channel = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  );
}

/**
 * WCAG contrast ratio between a foreground and background hex color.
 * Range is [1, 21]; order of arguments does not affect the result.
 */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * Extract the hex-valued `--ds-*` tokens declared inside the
 * `[data-ds-root][data-theme='<theme>'] { … }` block of a CSS source.
 *
 * Only direct hex literals (#rgb / #rrggbb) are returned; lines whose value is
 * a var(), rgba(), oklch(), or other non-hex expression are skipped because
 * they are not statically assertable from the CSS text alone.
 */
export function parseThemeTokens(
  css: string,
  theme: 'light' | 'dark',
): Record<string, string> {
  // Find the opening of the theme block. The selector uses single quotes in
  // ds-tokens.css; accept single or double quotes defensively.
  const selector = new RegExp(
    `\\[data-ds-root\\]\\[data-theme=['"]${theme}['"]\\]\\s*\\{`,
  );
  const open = css.search(selector);
  if (open === -1) {
    throw new Error(`parseThemeTokens: no block found for theme "${theme}"`);
  }

  // Walk from the opening brace to its matching close brace.
  const braceStart = css.indexOf('{', open);
  let depth = 0;
  let end = -1;
  for (let i = braceStart; i < css.length; i++) {
    const ch = css[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) {
    throw new Error(
      `parseThemeTokens: unterminated block for theme "${theme}"`,
    );
  }

  const body = css.slice(braceStart + 1, end);
  const tokenRe = /(--ds-[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g;
  const out: Record<string, string> = {};
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(body)) !== null) {
    const [, name, value] = match;
    if (name && value) out[name] = value;
  }
  return out;
}
