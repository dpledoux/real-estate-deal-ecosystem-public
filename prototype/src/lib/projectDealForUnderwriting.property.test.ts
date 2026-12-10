/**
 * Metamorphic / invariant property tests for projectDealForUnderwriting
 * (Regression-Spine P3 discovery lane).
 *
 * The example test pins "lender aggregate == $2.5M" for the Bridgewater fixture.
 * THESE assert the role-projection relationships that must hold for ANY set of
 * commitment amounts -- so the projection math can't silently start mis-summing
 * the aggregate or leaking an LP's individual line. fast-check shrinks any
 * counterexample to a minimal failing case.
 */
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { projectDealForUnderwriting } from './projectDealForUnderwriting'
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats'
import type { Deal } from '@/schemas/Deal'
import type { Viewer } from '@/schemas/Role'

const sponsor: Viewer = { role: 'sponsor', partyId: PARTY_IDS.sponsorDelgado }
const lender: Viewer = { role: 'lender', partyId: PARTY_IDS.lenderOkafor }

/**
 * A deal whose commitments carry FUZZED amounts but keep every other field (and
 * a valid lpPartyId) from the canonical fixture, by cloning real commitments and
 * cycling through them. Everything else on the deal is untouched.
 */
function dealWithAmounts(amounts: number[]): Deal {
  const base = bridgewaterFlats.capitalCommitments
  return {
    ...bridgewaterFlats,
    capitalCommitments: amounts.map((committedAmount, i) => ({
      ...base[i % base.length]!,
      committedAmount,
    })),
  }
}

const amountsArb = fc.array(fc.integer({ min: 0, max: 100_000_000 }), {
  minLength: 0,
  maxLength: 12,
})

describe('projectDealForUnderwriting — cross-role equity conservation (metamorphic)', () => {
  it('lender lpEquityAggregate === sum of what the sponsor sees, for any amounts', () => {
    fc.assert(
      fc.property(amountsArb, (amounts) => {
        const deal = dealWithAmounts(amounts)
        const sponsorView = projectDealForUnderwriting(deal, sponsor)
        const lenderView = projectDealForUnderwriting(deal, lender)

        const sponsorSum = sponsorView.capitalCommitments.reduce(
          (sum, c) => sum + c.committedAmount,
          0,
        )
        // The aggregate the lender is shown must equal the detail the sponsor is
        // shown, summed -- no commitment dropped, none double-counted.
        expect(lenderView.lpEquityAggregate).toBe(sponsorSum)
        // ...and the lender never sees individual LP lines.
        expect(lenderView.capitalCommitments).toHaveLength(0)
      }),
    )
  })
})

describe('projectDealForUnderwriting — LP isolation + no fabrication (invariant)', () => {
  it('an LP only ever sees commitments that are their own and exist in the deal', () => {
    const lpPartyIds = Array.from(
      new Set(bridgewaterFlats.capitalCommitments.map((c) => c.lpPartyId)),
    )

    fc.assert(
      fc.property(fc.constantFrom(...lpPartyIds), (partyId) => {
        const view = projectDealForUnderwriting(bridgewaterFlats, {
          role: 'lp',
          partyId,
        })
        // every returned commitment belongs to THIS lp...
        expect(view.capitalCommitments.every((c) => c.lpPartyId === partyId)).toBe(true)
        // ...and is a real commitment from the source deal, not fabricated
        // (the projection filters the original array, so refs are identical).
        expect(
          view.capitalCommitments.every((c) =>
            bridgewaterFlats.capitalCommitments.includes(c),
          ),
        ).toBe(true)
      }),
    )
  })
})
