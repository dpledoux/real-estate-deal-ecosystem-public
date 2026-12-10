import { Avatar, AvatarFallback } from '@/ui/avatar';
import { cn } from '@/lib/utils';
import { initialsOf } from './format';
import type { PartySeed, PersonaId } from './mock-data';

/** Persona → ring color via DS token. */
const PERSONA_RING: Record<PersonaId, string> = {
  sponsor: 'ring-[var(--ds-sponsor)]',
  investor: 'ring-[var(--ds-investor)]',
  lp: 'ring-[var(--ds-lp)]',
  broker: 'ring-[var(--ds-broker)]',
  lender: 'ring-[var(--ds-lender)]',
  attorney: 'ring-[var(--ds-attorney)]',
  title: 'ring-[var(--ds-title)]',
};

/** Persona → soft tint for the fallback surface. */
const PERSONA_FILL: Record<PersonaId, string> = {
  sponsor:
    'bg-[color-mix(in_srgb,var(--ds-sponsor)_18%,var(--ds-surface))] text-[var(--ds-sponsor)]',
  investor:
    'bg-[color-mix(in_srgb,var(--ds-investor)_18%,var(--ds-surface))] text-[var(--ds-investor)]',
  lp: 'bg-[color-mix(in_srgb,var(--ds-lp)_18%,var(--ds-surface))] text-[var(--ds-lp)]',
  broker:
    'bg-[color-mix(in_srgb,var(--ds-broker)_18%,var(--ds-surface))] text-[var(--ds-broker)]',
  lender:
    'bg-[color-mix(in_srgb,var(--ds-lender)_18%,var(--ds-surface))] text-[var(--ds-lender)]',
  attorney:
    'bg-[color-mix(in_srgb,var(--ds-attorney)_18%,var(--ds-surface))] text-[var(--ds-attorney)]',
  title:
    'bg-[color-mix(in_srgb,var(--ds-title)_18%,var(--ds-surface))] text-[var(--ds-title)]',
};

export interface PartyAvatarProps {
  party: PartySeed;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

/**
 * PartyAvatar (REA-8) — Avatar showing party initials with a persona-colored
 * ring + tinted fallback surface. Ring/fill come from `--ds-{persona}` tokens.
 */
export function PartyAvatar({ party, size = 'default', className }: PartyAvatarProps) {
  return (
    <Avatar
      data-slot="party-avatar"
      data-persona={party.persona}
      size={size}
      title={`${party.name} · ${party.firm}`}
      className={cn('ring-2', PERSONA_RING[party.persona], className)}
    >
      <AvatarFallback
        className={cn('font-medium', PERSONA_FILL[party.persona])}
      >
        {initialsOf(party.name)}
      </AvatarFallback>
    </Avatar>
  );
}
