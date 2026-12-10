/**
 * Property-based + metamorphic tests for the domain financial formatters
 * (Regression-Spine P3 discovery lane).
 *
 * format.test-by-example pins specific outputs ("$31.5M"); THESE assert the
 * relationships that must hold for EVERY input -- the class of bug a single
 * fixture can't prove. fast-check generates thousands of cases and shrinks any
 * counterexample to a minimal failing input.
 *
 * Scope = the financial formatters (money / percent / ratio / sign). initialsOf
 * is a party-name helper, not deal math, and its unicode-expansion edge cases
 * (toUpperCase can lengthen e.g. 'ss') are out of scope here.
 */
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import {
  EM_DASH,
  formatMoney,
  formatPercent,
  formatRatio,
  isNegative,
} from './format'

/** A finite double (excludes NaN / +-Infinity -- those are the "missing" path). */
const finite = (constraints?: fc.DoubleConstraints) =>
  fc.double({ noNaN: true, noDefaultInfinity: true, ...constraints })

const fractionDigits = fc.integer({ min: 0, max: 6 })

describe('format.ts — missing values always collapse to the em-dash', () => {
  it('every formatter returns EM_DASH for null / undefined / NaN', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<number | null | undefined>(null, undefined, NaN),
        (bad) => {
          expect(formatMoney(bad)).toBe(EM_DASH)
          expect(formatMoney(bad, { compact: true })).toBe(EM_DASH)
          expect(formatPercent(bad)).toBe(EM_DASH)
          expect(formatRatio(bad)).toBe(EM_DASH)
          expect(isNegative(bad)).toBe(false)
        },
      ),
    )
  })
})

describe('format.ts — finite values never leak NaN / the em-dash', () => {
  it('formatMoney(finite) is a real string, never "NaN", never EM_DASH', () => {
    fc.assert(
      fc.property(finite(), (v) => {
        const out = formatMoney(v)
        expect(out).not.toBe(EM_DASH)
        expect(out).not.toMatch(/NaN/)
      }),
    )
  })

  it('formatMoney(finite, compact) starts with $ or -$ and never "NaN"', () => {
    fc.assert(
      fc.property(finite({ min: -1e12, max: 1e12 }), (v) => {
        const out = formatMoney(v, { compact: true })
        expect(out).toMatch(/^-?\$/)
        expect(out).not.toMatch(/NaN/)
      }),
    )
  })
})

describe('format.ts — metamorphic: negation just prepends a minus (compact)', () => {
  it('formatMoney(-v, compact) === "-" + formatMoney(v, compact) for v > 0', () => {
    fc.assert(
      fc.property(finite({ min: 1e-3, max: 1e12 }), (v) => {
        expect(formatMoney(-v, { compact: true })).toBe(
          '-' + formatMoney(v, { compact: true }),
        )
      }),
    )
  })
})

describe('format.ts — compact suffix matches the magnitude bucket', () => {
  it('a non-negative value picks the right B/M/K suffix (or none below 1K)', () => {
    fc.assert(
      fc.property(finite({ min: 0, max: 1e12 }), (v) => {
        const out = formatMoney(v, { compact: true })
        if (v >= 1_000_000_000) expect(out.endsWith('B')).toBe(true)
        else if (v >= 1_000_000) expect(out.endsWith('M')).toBe(true)
        else if (v >= 1_000) expect(out.endsWith('K')).toBe(true)
        else expect(out).not.toMatch(/[BMK]$/)
      }),
    )
  })
})

describe('format.ts — unit suffixes are always present for finite values', () => {
  it('formatPercent(finite) ends with "%"', () => {
    fc.assert(
      fc.property(finite(), fractionDigits, (v, d) => {
        expect(formatPercent(v, d).endsWith('%')).toBe(true)
      }),
    )
  })

  it('formatRatio(finite) ends with "x"', () => {
    fc.assert(
      fc.property(finite(), fractionDigits, (v, d) => {
        expect(formatRatio(v, d).endsWith('x')).toBe(true)
      }),
    )
  })
})

describe('format.ts — isNegative agrees with the sign of finite values', () => {
  it('isNegative(finite) === (v < 0)', () => {
    fc.assert(
      fc.property(finite(), (v) => {
        expect(isNegative(v)).toBe(v < 0)
      }),
    )
  })
})
