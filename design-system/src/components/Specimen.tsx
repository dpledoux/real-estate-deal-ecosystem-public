import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/**
 * Gallery-only: a labelled type specimen. Renders sample text at a given font
 * size + tracking + family, with the token annotations beside it.
 *
 * ESCAPE HATCH: `sizeToken`/`trackingToken` are arbitrary runtime token names,
 * so there is no static utility Tailwind could pre-generate for them. We bind
 * them to `--specimen-size` / `--specimen-tracking` and consume via static
 * arbitrary-property utilities. Dynamic-var binding only — no literal values.
 */
export function Specimen({
  family,
  sizeToken,
  trackingToken,
  label,
  sample = 'Bridgewater Flats — 248 units',
}: {
  family: 'serif' | 'sans' | 'mono';
  sizeToken: string;
  trackingToken: string;
  label: string;
  sample?: string;
}) {
  const familyClass =
    family === 'serif'
      ? 'font-serif'
      : family === 'mono'
        ? 'font-mono'
        : 'font-sans';

  const specimenVars = {
    '--specimen-size': `var(${sizeToken})`,
    '--specimen-tracking': `var(${trackingToken})`,
  } as CSSProperties;

  return (
    <div
      data-specimen={sizeToken}
      className="flex flex-col gap-2 border-b border-[var(--ds-border-soft)] py-3"
    >
      <p
        className={cn(
          familyClass,
          'm-0 text-[length:var(--specimen-size)] leading-[1.15] tracking-[var(--specimen-tracking)] text-[var(--ds-text)]',
        )}
        // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: binds arbitrary runtime size/tracking tokens, not literal design values
        style={specimenVars}
      >
        {sample}
      </p>
      <div className="flex gap-3 font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        <span className="font-semibold text-[var(--ds-text)]">{label}</span>
        <span>{sizeToken}</span>
        <span>{trackingToken}</span>
      </div>
    </div>
  );
}
