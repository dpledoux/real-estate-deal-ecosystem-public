/**
 * DESIGN SYSTEM — TOKEN CATALOG (REA-5, isolated module)
 *
 * Single source of truth for the refined token system. The CSS in
 * `styles/ds-tokens.css` mirrors these names under `[data-ds-root]`; the
 * gallery and tests both iterate this catalog so the two never drift.
 *
 * This file is deliberately framework-free and imports NOTHING from the app
 * (no Zod schemas, no React). It is `as const` so derived types stay exact.
 *
 * Refinement notes vs. styles/tokens.css (the app baseline):
 *  - Warmer parchment canvas + true paper surface in light; deeper near-black
 *    with a faint warm cast in dark.
 *  - Restrained amber/terracotta accent retained (#d97757 dark / #c75a36 light).
 *  - Multi-stop diffuse elevation (3 stops per shadow) for a softer, more
 *    expensive feel.
 *  - Fraunces (serif display) + Inter (text/UI) self-hosted; mono unchanged.
 *  - Tighter, more deliberate type scale with explicit letter-spacing.
 */

/** Every token group resolves to a flat `{ name: cssValue }` record. */
type TokenGroup = Readonly<Record<string, string>>;

// ── Radius ─────────────────────────────────────────────────────────────────
export const radius = {
  '--ds-radius-xs': '4px',
  '--ds-radius-sm': '6px',
  '--ds-radius': '10px',
  '--ds-radius-lg': '14px',
  '--ds-radius-pill': '999px',
} as const satisfies TokenGroup;

// ── Spacing (4px base) ───────────────────────────────────────────────────────
export const spacing = {
  '--ds-space-1': '4px',
  '--ds-space-2': '8px',
  '--ds-space-3': '12px',
  '--ds-space-4': '16px',
  '--ds-space-5': '20px',
  '--ds-space-6': '24px',
  '--ds-space-8': '32px',
  '--ds-space-10': '40px',
  '--ds-space-12': '48px',
  '--ds-space-16': '64px',
  '--ds-space-24': '96px',
} as const satisfies TokenGroup;

// ── Typography: families + scale ─────────────────────────────────────────────
export const typographyFamily = {
  '--ds-font-serif':
    '"Fraunces", ui-serif, Georgia, "Times New Roman", serif',
  '--ds-font-sans':
    '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
  '--ds-font-mono':
    'ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Consolas, monospace',
} as const satisfies TokenGroup;

export const fontSize = {
  '--ds-text-xs': '12px',
  '--ds-text-sm': '13px',
  '--ds-text-base': '15px',
  '--ds-text-lg': '18px',
  '--ds-text-xl': '22px',
  '--ds-text-2xl': '28px',
  '--ds-text-3xl': '36px',
  '--ds-text-4xl': '48px',
} as const satisfies TokenGroup;

export const letterSpacing = {
  '--ds-tracking-tight': '-0.02em',
  '--ds-tracking-snug': '-0.01em',
  '--ds-tracking-normal': '0em',
  '--ds-tracking-wide': '0.04em',
} as const satisfies TokenGroup;

// ── Motion ───────────────────────────────────────────────────────────────────
export const motion = {
  '--ds-duration-fast': '150ms',
  '--ds-duration-mid': '220ms',
  '--ds-duration-slow': '320ms',
  '--ds-ease-default': 'cubic-bezier(0.4, 0, 0.2, 1)',
  '--ds-ease-state': 'cubic-bezier(0.4, 0, 0.2, 1)',
  '--ds-ease-emphasized': 'cubic-bezier(0.2, 0, 0, 1)',
} as const satisfies TokenGroup;

// ── Theme-scoped groups (resolve differently per data-theme) ─────────────────

export const surfaceDark = {
  '--ds-bg': '#191816',
  '--ds-surface': '#222120',
  '--ds-surface-2': '#302e2a',
  '--ds-surface-3': '#3a3833',
  '--ds-border': '#3b3935',
  '--ds-border-soft': '#2e2c29',
} as const satisfies TokenGroup;

export const surfaceLight = {
  '--ds-bg': '#f5f0e6',
  '--ds-surface': '#fffdf9',
  '--ds-surface-2': '#ece4d3',
  '--ds-surface-3': '#e1d8c3',
  '--ds-border': '#d6cdb8',
  '--ds-border-soft': '#e8e0cf',
} as const satisfies TokenGroup;

export const textDark = {
  '--ds-text': '#ece8df',
  '--ds-text-muted': '#9d978c',
  '--ds-text-dim': '#6f6a62',
} as const satisfies TokenGroup;

export const textLight = {
  '--ds-text': '#1e1b16',
  '--ds-text-muted': '#56503f',
  '--ds-text-dim': '#7a7363',
} as const satisfies TokenGroup;

export const accentDark = {
  '--ds-accent': '#b35330',
  '--ds-accent-hover': '#c46044',
  '--ds-accent-fg': '#ffffff',
  '--ds-accent-soft': 'rgba(179, 83, 48, 0.16)',
} as const satisfies TokenGroup;

export const accentLight = {
  '--ds-accent': '#b35330',
  '--ds-accent-hover': '#a24a2a',
  '--ds-accent-fg': '#ffffff',
  '--ds-accent-soft': 'rgba(179, 83, 48, 0.12)',
} as const satisfies TokenGroup;

export const personaDark = {
  '--ds-sponsor': '#e0546b',
  '--ds-investor': '#5b9bd5',
  '--ds-lp': '#5b9bd5',
  '--ds-broker': '#7cb342',
  '--ds-lender': '#e0a834',
  '--ds-attorney': '#7e57c2',
  '--ds-title': '#26a69a',
} as const satisfies TokenGroup;

export const personaLight = {
  '--ds-sponsor': '#c03a51',
  '--ds-investor': '#2f72ad',
  '--ds-lp': '#2f72ad',
  '--ds-broker': '#4f8324',
  '--ds-lender': '#a87614',
  '--ds-attorney': '#5a3a9c',
  '--ds-title': '#0e837a',
} as const satisfies TokenGroup;

export const semanticDark = {
  '--ds-success': '#7fbf7b',
  '--ds-warn': '#e0b34a',
  '--ds-danger': '#d96a6a',
  '--ds-info': '#5b9bd5',
} as const satisfies TokenGroup;

export const semanticLight = {
  '--ds-success': '#2e7c33',
  '--ds-warn': '#9a6b0e',
  '--ds-danger': '#b1382f',
  '--ds-info': '#2f72ad',
} as const satisfies TokenGroup;

export const elevationDark = {
  '--ds-shadow-1':
    'inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 2px rgba(0,0,0,0.40), 0 2px 6px rgba(0,0,0,0.32)',
  '--ds-shadow-2':
    'inset 0 1px 0 rgba(255,255,255,0.05), 0 3px 6px rgba(0,0,0,0.42), 0 10px 22px rgba(0,0,0,0.46)',
  '--ds-shadow-3':
    'inset 0 1px 0 rgba(255,255,255,0.06), 0 6px 12px rgba(0,0,0,0.40), 0 18px 40px rgba(0,0,0,0.52)',
} as const satisfies TokenGroup;

export const elevationLight = {
  '--ds-shadow-1':
    '0 1px 2px rgba(31,27,22,0.10), 0 2px 6px rgba(31,27,22,0.10), 0 0 1px rgba(31,27,22,0.08)',
  '--ds-shadow-2':
    '0 2px 5px rgba(31,27,22,0.14), 0 8px 18px rgba(31,27,22,0.16), 0 0 1px rgba(31,27,22,0.10)',
  '--ds-shadow-3':
    '0 6px 12px rgba(31,27,22,0.16), 0 18px 40px rgba(31,27,22,0.22), 0 0 1px rgba(31,27,22,0.12)',
} as const satisfies TokenGroup;

export const focusDark = {
  '--ds-focus-ring': '0 0 0 2px var(--ds-bg), 0 0 0 4px var(--ds-accent)',
} as const satisfies TokenGroup;

export const focusLight = {
  '--ds-focus-ring': '0 0 0 2px var(--ds-bg), 0 0 0 4px var(--ds-accent)',
} as const satisfies TokenGroup;

// ── Theme-invariant groups (same value in both themes) ───────────────────────
export const themeInvariantGroups = {
  radius,
  spacing,
  typographyFamily,
  fontSize,
  letterSpacing,
  motion,
} as const;

// ── Per-theme assembly ───────────────────────────────────────────────────────
export const darkTokens = {
  ...surfaceDark,
  ...textDark,
  ...accentDark,
  ...personaDark,
  ...semanticDark,
  ...elevationDark,
  ...focusDark,
} as const;

export const lightTokens = {
  ...surfaceLight,
  ...textLight,
  ...accentLight,
  ...personaLight,
  ...semanticLight,
  ...elevationLight,
  ...focusLight,
} as const;

/** Tokens that are identical across themes, flattened. */
export const invariantTokens = {
  ...radius,
  ...spacing,
  ...typographyFamily,
  ...fontSize,
  ...letterSpacing,
  ...motion,
} as const;

/** Complete resolved token set for a given theme (invariant + themed). */
export const themedTokens = {
  light: { ...invariantTokens, ...lightTokens },
  dark: { ...invariantTokens, ...darkTokens },
} as const;

// ── Derived types ────────────────────────────────────────────────────────────
export type DsTheme = keyof typeof themedTokens;
export type InvariantTokenName = keyof typeof invariantTokens;
export type ThemedTokenName = keyof typeof darkTokens;
export type TokenName = keyof (typeof themedTokens)['dark'];

/** Persona identity tokens, enumerated for the gallery (no magic strings). */
export const PERSONA_TOKENS = [
  { id: 'sponsor', token: '--ds-sponsor' },
  { id: 'investor', token: '--ds-investor' },
  { id: 'lp', token: '--ds-lp' },
  { id: 'broker', token: '--ds-broker' },
  { id: 'lender', token: '--ds-lender' },
  { id: 'attorney', token: '--ds-attorney' },
  { id: 'title', token: '--ds-title' },
] as const satisfies ReadonlyArray<{ id: string; token: ThemedTokenName }>;

export const SEMANTIC_TOKENS = [
  { id: 'success', token: '--ds-success' },
  { id: 'warn', token: '--ds-warn' },
  { id: 'danger', token: '--ds-danger' },
  { id: 'info', token: '--ds-info' },
] as const satisfies ReadonlyArray<{ id: string; token: ThemedTokenName }>;

export const SURFACE_TOKENS = [
  '--ds-bg',
  '--ds-surface',
  '--ds-surface-2',
  '--ds-surface-3',
  '--ds-border',
  '--ds-border-soft',
] as const satisfies ReadonlyArray<ThemedTokenName>;

export const TEXT_RAMP_TOKENS = [
  '--ds-text',
  '--ds-text-muted',
  '--ds-text-dim',
] as const satisfies ReadonlyArray<ThemedTokenName>;

export const ACCENT_TOKENS = [
  '--ds-accent',
  '--ds-accent-hover',
  '--ds-accent-fg',
  '--ds-accent-soft',
] as const satisfies ReadonlyArray<ThemedTokenName>;

export const ELEVATION_TOKENS = [
  '--ds-shadow-1',
  '--ds-shadow-2',
  '--ds-shadow-3',
] as const satisfies ReadonlyArray<ThemedTokenName>;

/** Serif display scale specimens (Fraunces). */
export const SERIF_SCALE = [
  { token: '--ds-text-4xl', label: 'Display', tracking: '--ds-tracking-tight' },
  { token: '--ds-text-3xl', label: 'Title', tracking: '--ds-tracking-tight' },
  { token: '--ds-text-2xl', label: 'Heading', tracking: '--ds-tracking-snug' },
  { token: '--ds-text-xl', label: 'Subheading', tracking: '--ds-tracking-snug' },
] as const satisfies ReadonlyArray<{
  token: InvariantTokenName;
  label: string;
  tracking: InvariantTokenName;
}>;

/** Sans text/UI scale specimens (Inter). */
export const SANS_SCALE = [
  { token: '--ds-text-lg', label: 'Lead', tracking: '--ds-tracking-normal' },
  { token: '--ds-text-base', label: 'Body', tracking: '--ds-tracking-normal' },
  { token: '--ds-text-sm', label: 'Small', tracking: '--ds-tracking-normal' },
  { token: '--ds-text-xs', label: 'Caption', tracking: '--ds-tracking-wide' },
] as const satisfies ReadonlyArray<{
  token: InvariantTokenName;
  label: string;
  tracking: InvariantTokenName;
}>;

export const SPACING_TOKENS = Object.keys(
  spacing,
) as ReadonlyArray<InvariantTokenName>;

export const RADIUS_TOKENS = Object.keys(
  radius,
) as ReadonlyArray<InvariantTokenName>;

export const MOTION_DURATION_TOKENS = [
  '--ds-duration-fast',
  '--ds-duration-mid',
  '--ds-duration-slow',
] as const satisfies ReadonlyArray<InvariantTokenName>;
