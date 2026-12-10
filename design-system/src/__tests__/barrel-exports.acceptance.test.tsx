// @vitest-environment jsdom
/**
 * REA-39 — Barrel re-export + Card-conformance acceptance tests.
 *
 * AC#1 — Every required DS symbol is re-exported from BOTH barrels:
 *   - `@/lib`   (the CONSUMER entry — load-bearing for `@rede/design-system`)
 *   - `@/index` (the gallery barrel — story parity)
 * AC#3 — The `Card` exported FROM `@/lib` renders inside a mounted DS root,
 *   carries its DS token classes, resolves `--ds-shadow-1` to the real token
 *   value, and leaks no hardcoded literals inline.
 *
 * Imports use the `@` → `./src` alias (mirrors tooltip.test.tsx). Radix is not
 * involved here, but jsdom polyfills mirror the existing suite for parity in
 * case a future Card slot pulls in a Radix primitive.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';

// AC#1: pull the FULL required set from the consumer entry…
import {
  Card as CardLib,
  CardHeader as CardHeaderLib,
  CardFooter as CardFooterLib,
  CardTitle as CardTitleLib,
  CardAction as CardActionLib,
  CardDescription as CardDescriptionLib,
  CardContent as CardContentLib,
  Badge as BadgeLib,
  badgeVariants as badgeVariantsLib,
  Avatar as AvatarLib,
  AvatarImage as AvatarImageLib,
  AvatarFallback as AvatarFallbackLib,
  AvatarBadge as AvatarBadgeLib,
  AvatarGroup as AvatarGroupLib,
  AvatarGroupCount as AvatarGroupCountLib,
  Tooltip as TooltipLib,
  TooltipTrigger as TooltipTriggerLib,
  TooltipContent as TooltipContentLib,
  TooltipProvider as TooltipProviderLib,
} from '@/lib';

// …and the SAME set from the gallery barrel.
import {
  Card as CardIdx,
  CardHeader as CardHeaderIdx,
  CardFooter as CardFooterIdx,
  CardTitle as CardTitleIdx,
  CardAction as CardActionIdx,
  CardDescription as CardDescriptionIdx,
  CardContent as CardContentIdx,
  Badge as BadgeIdx,
  badgeVariants as badgeVariantsIdx,
  Avatar as AvatarIdx,
  AvatarImage as AvatarImageIdx,
  AvatarFallback as AvatarFallbackIdx,
  AvatarBadge as AvatarBadgeIdx,
  AvatarGroup as AvatarGroupIdx,
  AvatarGroupCount as AvatarGroupCountIdx,
  Tooltip as TooltipIdx,
  TooltipTrigger as TooltipTriggerIdx,
  TooltipContent as TooltipContentIdx,
  TooltipProvider as TooltipProviderIdx,
} from '@/index';

import { themedTokens } from '@/tokens';
import { mountDsRoot, resolveVar } from './helpers';

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('REA-39 AC#1 — required symbols re-exported from the CONSUMER entry (@/lib)', () => {
  it('exports all Card sub-components as functions', () => {
    expect(CardLib).toBeTypeOf('function');
    expect(CardHeaderLib).toBeTypeOf('function');
    expect(CardFooterLib).toBeTypeOf('function');
    expect(CardTitleLib).toBeTypeOf('function');
    expect(CardActionLib).toBeTypeOf('function');
    expect(CardDescriptionLib).toBeTypeOf('function');
    expect(CardContentLib).toBeTypeOf('function');
  });

  it('exports Badge as a function and badgeVariants as a defined value', () => {
    expect(BadgeLib).toBeTypeOf('function');
    // badgeVariants is a cva() factory → a callable value, not a component.
    expect(badgeVariantsLib).toBeDefined();
    expect(badgeVariantsLib).toBeTypeOf('function');
  });

  it('exports all Avatar sub-components as functions', () => {
    expect(AvatarLib).toBeTypeOf('function');
    expect(AvatarImageLib).toBeTypeOf('function');
    expect(AvatarFallbackLib).toBeTypeOf('function');
    expect(AvatarBadgeLib).toBeTypeOf('function');
    expect(AvatarGroupLib).toBeTypeOf('function');
    expect(AvatarGroupCountLib).toBeTypeOf('function');
  });

  it('exports all Tooltip sub-components as functions', () => {
    expect(TooltipLib).toBeTypeOf('function');
    expect(TooltipTriggerLib).toBeTypeOf('function');
    expect(TooltipContentLib).toBeTypeOf('function');
    expect(TooltipProviderLib).toBeTypeOf('function');
  });
});

describe('REA-39 AC#1 — same set re-exported from the GALLERY barrel (@/index)', () => {
  it('exports all Card sub-components as functions', () => {
    expect(CardIdx).toBeTypeOf('function');
    expect(CardHeaderIdx).toBeTypeOf('function');
    expect(CardFooterIdx).toBeTypeOf('function');
    expect(CardTitleIdx).toBeTypeOf('function');
    expect(CardActionIdx).toBeTypeOf('function');
    expect(CardDescriptionIdx).toBeTypeOf('function');
    expect(CardContentIdx).toBeTypeOf('function');
  });

  it('exports Badge as a function and badgeVariants as a defined value', () => {
    expect(BadgeIdx).toBeTypeOf('function');
    expect(badgeVariantsIdx).toBeDefined();
    expect(badgeVariantsIdx).toBeTypeOf('function');
  });

  it('exports all Avatar sub-components as functions', () => {
    expect(AvatarIdx).toBeTypeOf('function');
    expect(AvatarImageIdx).toBeTypeOf('function');
    expect(AvatarFallbackIdx).toBeTypeOf('function');
    expect(AvatarBadgeIdx).toBeTypeOf('function');
    expect(AvatarGroupIdx).toBeTypeOf('function');
    expect(AvatarGroupCountIdx).toBeTypeOf('function');
  });

  it('exports all Tooltip sub-components as functions', () => {
    expect(TooltipIdx).toBeTypeOf('function');
    expect(TooltipTriggerIdx).toBeTypeOf('function');
    expect(TooltipContentIdx).toBeTypeOf('function');
    expect(TooltipProviderIdx).toBeTypeOf('function');
  });

  it('both barrels expose the SAME component identity (single source, no shadow fork)', () => {
    // Re-exports must point at the SAME module object, not a divergent copy.
    expect(CardLib).toBe(CardIdx);
    expect(BadgeLib).toBe(BadgeIdx);
    expect(AvatarBadgeLib).toBe(AvatarBadgeIdx);
    expect(TooltipContentLib).toBe(TooltipContentIdx);
  });
});

describe('REA-39 AC#3 — Card from @/lib conforms to the DS under [data-ds-root]', () => {
  it('renders [data-slot="card"], carries DS token classes, resolves the real --ds-shadow-1, and leaks no inline literals', () => {
    const root = mountDsRoot('light');
    render(
      <CardLib data-testid="c">
        <CardContentLib>body</CardContentLib>
      </CardLib>,
      { container: root },
    );

    const card = root.querySelector<HTMLElement>('[data-slot="card"]');
    expect(card).not.toBeNull();

    // DS token-driven box model (sourced from the EXPORTED component, not the
    // raw ui/card.tsx). A misconfigured Tailwind scale stripping these would
    // fail here, not slip through a behavior-only assertion.
    expect(card!.classList.contains('bg-card')).toBe(true);
    expect(card!.classList.contains('text-card-foreground')).toBe(true);
    expect(card!.classList.contains('rounded-xl')).toBe(true);
    expect(card!.classList.contains('shadow-sm')).toBe(true);
    expect(card!.classList.contains('border')).toBe(true);

    // The shadow token resolves to the REAL light-theme value (not a fallback,
    // not 0). themedTokens.light is the single source ds-tokens.css mirrors.
    const expectedShadow = themedTokens.light['--ds-shadow-1'];
    expect(expectedShadow).toBeTruthy();
    expect(resolveVar(root, '--ds-shadow-1')).toBe(expectedShadow);

    // No hardcoded hex or px literal smuggled into the card's inline style.
    const inline = card!.getAttribute('style') ?? '';
    expect(inline).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(inline).not.toMatch(/\b\d+px\b/);
  });
});
