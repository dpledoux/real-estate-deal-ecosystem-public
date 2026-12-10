/**
 * Generic projection invariants (Regression-Spine P3 follow-on / generic sensors).
 *
 * The per-projection example + property tests prove role-specific behaviour. THIS
 * file asserts the invariants EVERY role-projection must satisfy, across all of
 * them at once, with fast-check generating the viewer. A projection that starts
 * mutating the deal, becomes non-deterministic, or fabricates a party it was
 * never given is caught here no matter which of the nine projections regresses --
 * one net over the whole projection layer.
 */
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats'
import type { Deal } from '@/schemas/Deal'
import type { Viewer } from '@/schemas/Role'
import { projectDeal } from './projectDeal'
import { projectDealForSourcing } from './projectDealForSourcing'
import { projectDealForLoi } from './projectDealForLoi'
import { projectDealForSourceLOI } from './projectDealForSourceLOI'
import { projectDealForUnderwriting } from './projectDealForUnderwriting'
import { projectDealForDd } from './projectDealForDd'
import { projectDealForCapitalRaise } from './projectDealForCapitalRaise'
import { projectDealForClosing } from './projectDealForClosing'
import { projectDealForAMExit } from './projectDealForAMExit'

type Projection = (deal: Deal, viewer: Viewer) => unknown

const PROJECTIONS: ReadonlyArray<{ name: string; fn: Projection }> = [
  { name: 'projectDeal', fn: projectDeal },
  { name: 'sourcing', fn: projectDealForSourcing },
  { name: 'loi', fn: projectDealForLoi },
  { name: 'sourceLOI', fn: projectDealForSourceLOI },
  { name: 'underwriting', fn: projectDealForUnderwriting },
  { name: 'dd', fn: projectDealForDd },
  { name: 'capitalRaise', fn: projectDealForCapitalRaise },
  { name: 'closing', fn: projectDealForClosing },
  { name: 'amExit', fn: projectDealForAMExit },
]

// Every role paired with a valid partyId from the canonical fixture.
const VIEWERS: Viewer[] = [
  { role: 'sponsor', partyId: PARTY_IDS.sponsorDelgado },
  { role: 'lender', partyId: PARTY_IDS.lenderOkafor },
  { role: 'broker', partyId: PARTY_IDS.brokerCastellano },
  { role: 'lp', partyId: PARTY_IDS.lpSunrise },
  { role: 'attorney', partyId: PARTY_IDS.attorneyNkemdirim },
  { role: 'title', partyId: PARTY_IDS.titleWeston },
]
const viewerArb = fc.constantFrom(...VIEWERS)

const knownPartyIds = new Set(bridgewaterFlats.parties.map((p) => p.id))

describe('all projections — purity: never mutate the input deal', () => {
  for (const { name, fn } of PROJECTIONS) {
    it(`${name} leaves the deal unchanged, for any viewer`, () => {
      fc.assert(
        fc.property(viewerArb, (viewer) => {
          const deal = structuredClone(bridgewaterFlats)
          const before = structuredClone(deal)
          fn(deal, viewer)
          expect(deal).toEqual(before)
        }),
      )
    })
  }
})

describe('all projections — determinism: same inputs -> deep-equal output', () => {
  for (const { name, fn } of PROJECTIONS) {
    it(`${name} is deterministic, for any viewer`, () => {
      fc.assert(
        fc.property(viewerArb, (viewer) => {
          const a = fn(structuredClone(bridgewaterFlats), viewer)
          const b = fn(structuredClone(bridgewaterFlats), viewer)
          expect(a).toEqual(b)
        }),
      )
    })
  }
})

describe('all projections — no party fabrication: returned parties exist in the deal', () => {
  for (const { name, fn } of PROJECTIONS) {
    it(`${name} never invents a party, for any viewer`, () => {
      fc.assert(
        fc.property(viewerArb, (viewer) => {
          const out = fn(bridgewaterFlats, viewer) as {
            parties?: ReadonlyArray<{ id: string }>
          }
          if (!Array.isArray(out.parties)) return // projection has no parties field
          for (const party of out.parties) {
            expect(knownPartyIds.has(party.id)).toBe(true)
          }
        }),
      )
    })
  }
})
