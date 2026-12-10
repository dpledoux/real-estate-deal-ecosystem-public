/**
 * Unit tests for MSW deal handlers / portfolio data.
 *
 * Importing ALL_DEALS triggers DealSchema.parse() for every fixture at module
 * init — any schema drift is a hard error before any test runs.  The tests
 * then assert data-level shape, stage coverage, and regression contracts.
 */
import { describe, it, expect } from 'vitest';
import { ALL_DEALS } from './deals';
import { DealSchema } from '@/schemas/Deal';
import { z } from 'zod';

describe('GET /api/deals — list endpoint shape', () => {
  it('returns at least 5 deals', () => {
    expect(ALL_DEALS.length).toBeGreaterThanOrEqual(5);
  });

  it('every item satisfies DealSchema', () => {
    const result = z.array(DealSchema).safeParse(ALL_DEALS);
    expect(result.success).toBe(true);
  });

  it('deals collectively span all 6 stages', () => {
    const stages = new Set(ALL_DEALS.map((d) => d.currentStage));
    expect(stages.has('sourcing')).toBe(true);
    expect(stages.has('loi')).toBe(true);
    expect(stages.has('dd')).toBe(true);
    expect(stages.has('closing')).toBe(true);
    expect(stages.has('asset-mgmt')).toBe(true);
    expect(stages.has('exit')).toBe(true);
  });
});

describe('GET /api/deals/:dealId — no regression', () => {
  it('bridgewater-flats fixture is present in the portfolio', () => {
    const bw = ALL_DEALS.find((d) => d.name === 'Bridgewater Flats');
    expect(bw).toBeDefined();
    expect(DealSchema.safeParse(bw).success).toBe(true);
  });

  it('every deal id is unique (no duplicate UUIDs)', () => {
    const ids = ALL_DEALS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('projection compatibility', () => {
  it('at least one deal has lender/attorney/title parties (Story 2 testable)', () => {
    const hasHiddenPersonas = ALL_DEALS.some((d) =>
      d.parties.some((p) => p.role === 'lender' || p.role === 'attorney' || p.role === 'title'),
    );
    expect(hasHiddenPersonas).toBe(true);
  });
});
