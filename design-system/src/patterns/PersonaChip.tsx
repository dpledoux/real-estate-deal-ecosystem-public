import { Badge } from '@/ui/badge';
import { cn } from '@/lib/utils';
import { PERSONA_LABEL, type PersonaId } from './mock-data';

export interface PersonaChipProps {
  persona: PersonaId;
  /** Override the displayed text (defaults to the persona label). */
  label?: string;
  className?: string;
}

/**
 * PersonaChip (REA-8) — a Badge tinted by the persona's `--ds-{persona}` token.
 * Persona tones already exist on the Badge primitive, so this is a thin,
 * domain-named wrapper that guarantees consistent persona theming.
 */
export function PersonaChip({ persona, label, className }: PersonaChipProps) {
  return (
    <Badge
      data-slot="persona-chip"
      data-persona={persona}
      tone={persona}
      className={cn(className)}
    >
      {label ?? PERSONA_LABEL[persona]}
    </Badge>
  );
}
