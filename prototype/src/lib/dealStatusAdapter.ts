import { type DealStatus } from '@/schemas/Deal';
import { type DealStatus as DsStatusPillStatus } from '@rede/design-system';

/** Maps every prototype DealStatus to the DS StatusPill's DealStatus. Total — no fallthrough. */
export function toDsStatus(status: DealStatus): DsStatusPillStatus {
  switch (status) {
    case 'live':        return 'on-track';
    case 'closed-won':  return 'closed';
    case 'closed-lost': return 'blocked';
    case 'on-hold':     return 'at-risk';
    default: {
      const _exhaustive: never = status;
      throw new Error(`Unhandled DealStatus: ${_exhaustive}`);
    }
  }
}
