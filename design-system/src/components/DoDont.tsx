import { Check, X } from 'lucide-react';

import { Badge } from '@/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/card';

/**
 * Gallery-only: a two-column do / don't pair. The left card states the
 * recommended practice (success tone); the right states the anti-pattern
 * (danger tone). Tests assert at least one `[data-dodont]` pair on the Style
 * Guide page, so the attribute is the contract.
 */
export function DoDont({
  topic,
  doText,
  dontText,
}: {
  topic: string;
  doText: string;
  dontText: string;
}) {
  return (
    <div
      data-dodont={topic}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <Card data-dodont-do className="border-[color-mix(in_srgb,var(--ds-success)_28%,var(--ds-border))]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[length:var(--ds-text-base)]">
            <Badge tone="success" aria-hidden>
              <Check />
            </Badge>
            Do
          </CardTitle>
        </CardHeader>
        <CardContent className="text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
          {doText}
        </CardContent>
      </Card>

      <Card data-dodont-dont className="border-[color-mix(in_srgb,var(--ds-danger)_28%,var(--ds-border))]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[length:var(--ds-text-base)]">
            <Badge tone="danger" aria-hidden>
              <X />
            </Badge>
            Don&apos;t
          </CardTitle>
        </CardHeader>
        <CardContent className="text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
          {dontText}
        </CardContent>
      </Card>
    </div>
  );
}
