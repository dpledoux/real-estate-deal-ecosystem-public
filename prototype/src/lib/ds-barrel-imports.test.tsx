// @vitest-environment jsdom
/**
 * REA-39 AC#4 — end-to-end prototype import of the DS barrel.
 *
 * This exercises the BUILT `@rede/design-system` package (resolved via the
 * workspace symlink → design-system/lib-dist, the output of `build:lib`), NOT
 * the design-system source aliases. It proves a downstream consumer can import
 * Card / Badge / Avatar / Tooltip from the published surface and render them.
 *
 * PREREQUISITE: `npm --prefix design-system run build:lib` must have run, since
 * lib-dist/ is gitignored and generated.
 *
 * REA-36 sensor: AvatarBadge was the symbol missing before REA-39 — its export
 * from the package is the flip-green signal that the barrel re-export landed.
 */
import { describe, expect, it, afterEach } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import {
  Card,
  CardContent,
  Badge,
  Avatar,
  AvatarFallback,
  AvatarBadge,
  AvatarGroup,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rede/design-system'

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

describe('REA-39 AC#4 — @rede/design-system barrel is importable + renderable downstream', () => {
  it('exposes every required symbol from the BUILT package', () => {
    expect(Card).toBeTypeOf('function')
    expect(CardContent).toBeTypeOf('function')
    expect(Badge).toBeTypeOf('function')
    expect(Avatar).toBeTypeOf('function')
    expect(AvatarFallback).toBeTypeOf('function')
    expect(AvatarGroup).toBeTypeOf('function')
    expect(Tooltip).toBeTypeOf('function')
    expect(TooltipContent).toBeTypeOf('function')
    expect(TooltipProvider).toBeTypeOf('function')
    expect(TooltipTrigger).toBeTypeOf('function')
  })

  it('renders a smoke tree exposing [data-slot="card"] and [data-slot="badge"]', () => {
    render(
      <Card data-testid="c">
        <CardContent>
          <Badge>new</Badge>
        </CardContent>
      </Card>,
    )
    expect(document.querySelector('[data-slot="card"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="badge"]')).not.toBeNull()
  })

  it('GAMING GUARD: the rendered Card carries the DS token classes from the BUILT package, not a stripped shadow copy', () => {
    // Discriminator: `bg-card` / `rounded-xl` / `shadow-sm` are emitted by the
    // real design-system ui/card.tsx. If `@rede/design-system` were resolving
    // to a prototype shadow copy (or a misconfigured/empty build) these classes
    // would be absent — so this is the byte-level guard that we imported the
    // genuine published surface, not an aliased look-alike.
    render(
      <Card data-testid="c">
        <CardContent>body</CardContent>
      </Card>,
    )
    const card = document.querySelector<HTMLElement>('[data-slot="card"]')
    expect(card).not.toBeNull()
    expect(card!.classList.contains('bg-card')).toBe(true)
    expect(card!.classList.contains('rounded-xl')).toBe(true)
    expect(card!.classList.contains('shadow-sm')).toBe(true)
  })

  it('REA-36 sensor: AvatarBadge exported from @rede/design-system', () => {
    // This was the expected_failure path before REA-39 landed (AvatarBadge was
    // not re-exported from the consumer barrel). Flipping green confirms the
    // barrel re-export reaches the BUILT package surface.
    expect(AvatarBadge).toBeTypeOf('function')
  })
})
