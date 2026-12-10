import { describe, it, expect } from 'vitest';
import { toDsStatus } from './dealStatusAdapter';
import { DEAL_STATUSES } from '@rede/design-system';

describe('toDsStatus — totality', () => {
  it('maps "live" to "on-track"', () => {
    expect(toDsStatus('live')).toBe('on-track');
  });

  it('maps "closed-won" to "closed"', () => {
    expect(toDsStatus('closed-won')).toBe('closed');
  });

  it('maps "closed-lost" to "blocked"', () => {
    expect(toDsStatus('closed-lost')).toBe('blocked');
  });

  it('maps "on-hold" to "at-risk"', () => {
    expect(toDsStatus('on-hold')).toBe('at-risk');
  });

  it('every mapped value is a valid DS DealStatus', () => {
    const prototypeDealStatuses = ['live', 'closed-won', 'closed-lost', 'on-hold'] as const;
    for (const status of prototypeDealStatuses) {
      const mapped = toDsStatus(status);
      expect(DEAL_STATUSES).toContain(mapped);
    }
  });
});
