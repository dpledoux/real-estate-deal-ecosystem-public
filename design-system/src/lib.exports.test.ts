/**
 * REA-37 — consumer-entry export contract.
 *
 * Pure module-export check (no render): asserts the Card / Avatar / Badge /
 * Tooltip primitives are reachable from the `@rede/design-system` consumer
 * entry (`./lib`), that the pre-existing surface is untouched, and that an
 * out-of-scope primitive (Dialog) is deliberately NOT promoted.
 */
import { describe, it, expect } from 'vitest';

import * as DS from './lib';

describe('DS consumer entry — newly promoted primitives (AC1)', () => {
  const componentExports = [
    // Card family
    'Card',
    'CardHeader',
    'CardFooter',
    'CardTitle',
    'CardAction',
    'CardDescription',
    'CardContent',
    // Avatar family
    'Avatar',
    'AvatarImage',
    'AvatarFallback',
    'AvatarBadge',
    'AvatarGroup',
    'AvatarGroupCount',
    // Badge + Tooltip
    'Badge',
    'Tooltip',
    'TooltipTrigger',
    'TooltipContent',
    'TooltipProvider',
    // cva variants factory (also a function)
    'badgeVariants',
  ] as const;

  it.each(componentExports)('exposes %s as a function', (name) => {
    expect(typeof (DS as Record<string, unknown>)[name]).toBe('function');
  });
});

describe('DS consumer entry — pre-existing surface intact (AC1b)', () => {
  it('still exposes the cn helper', () => {
    expect(typeof DS.cn).toBe('function');
  });

  it('still exposes the Button primitive', () => {
    expect(typeof DS.Button).toBe('function');
  });

  it('still exposes the DesignSystemThemeProvider', () => {
    expect(typeof DS.DesignSystemThemeProvider).toBe('function');
  });

  it('still exposes at least one domain pattern (StatusPill, PageHeader)', () => {
    expect(typeof DS.StatusPill).toBe('function');
    expect(typeof DS.PageHeader).toBe('function');
  });
});

describe('DS consumer entry — scope boundary', () => {
  // Dialog is intentionally NOT promoted to the consumer entry in REA-37.
  // This expected-failure documents the boundary: if Dialog ever appears on
  // `./lib`, this test flips green and flags the scope drift for review.
  it.fails('does NOT expose Dialog from the consumer entry', () => {
    expect(typeof (DS as Record<string, unknown>).Dialog).toBe('function');
  });
});
