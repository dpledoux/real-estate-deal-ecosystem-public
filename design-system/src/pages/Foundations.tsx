import type { CSSProperties, ReactNode } from 'react';
import { Swatch } from '@/components/Swatch';
import { Specimen } from '@/components/Specimen';
import { TokenRow } from '@/components/TokenRow';
import { ElevationSample, SpacingSample } from '@/components/TokenSamples';
import { Separator } from '@/ui/separator';
import {
  ACCENT_TOKENS,
  ELEVATION_TOKENS,
  MOTION_DURATION_TOKENS,
  PERSONA_TOKENS,
  RADIUS_TOKENS,
  SANS_SCALE,
  SEMANTIC_TOKENS,
  SERIF_SCALE,
  SPACING_TOKENS,
  SURFACE_TOKENS,
  TEXT_RAMP_TOKENS,
} from '@/tokens';

/**
 * Foundations — renders every token group by iterating the tokens.ts catalog.
 * Color, typography, spacing, radius, elevation, motion, focus ring. Each
 * swatch/row resolves its value live from the active [data-ds-root] theme.
 *
 * All layout/spacing comes from Tailwind utilities (gap-*, py-*, h-*, …) mapped
 * to the DS spacing scale. The only inline styles are the sanctioned CSS-var
 * bridges where a sample must paint an ARBITRARY runtime token value.
 */
export function Foundations() {
  return (
    <div data-ds-foundations className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 font-serif text-[length:var(--ds-text-3xl)] font-semibold tracking-[var(--ds-tracking-tight)]">
          Foundations
        </h1>
        <p className="m-0 max-w-[60ch] text-[var(--ds-text-muted)]">
          The token catalog, rendered live. Toggle the theme to confirm every
          value resolves in both light and dark.
        </p>
      </header>

      <Section title="Color — Surfaces">
        <SwatchGrid>
          {SURFACE_TOKENS.map((t) => (
            <Swatch key={t} token={t} label={t} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Color — Text ramp">
        <SwatchGrid>
          {TEXT_RAMP_TOKENS.map((t) => (
            <Swatch key={t} token={t} label={t} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Color — Accent">
        <SwatchGrid>
          {ACCENT_TOKENS.map((t) => (
            <Swatch key={t} token={t} label={t} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Color — Persona accents">
        <SwatchGrid>
          {PERSONA_TOKENS.map((p) => (
            <Swatch key={p.id} token={p.token} label={p.id} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Color — Semantic">
        <SwatchGrid>
          {SEMANTIC_TOKENS.map((s) => (
            <Swatch key={s.id} token={s.token} label={s.id} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Typography — Fraunces (serif display)">
        {SERIF_SCALE.map((s) => (
          <Specimen
            key={s.token}
            family="serif"
            sizeToken={s.token}
            trackingToken={s.tracking}
            label={s.label}
          />
        ))}
      </Section>

      <Section title="Typography — Inter (text / UI)">
        {SANS_SCALE.map((s) => (
          <Specimen
            key={s.token}
            family="sans"
            sizeToken={s.token}
            trackingToken={s.tracking}
            label={s.label}
            sample="Clear, legible UI text for tables, labels, and figures."
          />
        ))}
      </Section>

      <Section title="Spacing (4px base)">
        <div className="flex flex-col gap-2">
          {SPACING_TOKENS.map((t) => (
            <SpacingSample key={t} token={t} />
          ))}
        </div>
      </Section>

      <Section title="Radius">
        <SwatchGrid>
          {RADIUS_TOKENS.map((t) => (
            <RadiusSample key={t} token={t} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Elevation">
        <SwatchGrid>
          {ELEVATION_TOKENS.map((t) => (
            <ElevationSample key={t} token={t} />
          ))}
        </SwatchGrid>
      </Section>

      <Section title="Motion (respects reduced-motion)">
        <div className="flex flex-col">
          {MOTION_DURATION_TOKENS.map((t) => (
            <TokenRow key={t} token={t} />
          ))}
        </div>
      </Section>

      <Section title="Focus ring">
        <button
          type="button"
          data-focus-sample
          className="self-start rounded-[var(--ds-radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-surface)] px-4 py-2 font-[inherit] text-[var(--ds-text)] shadow-[var(--ds-focus-ring)]"
        >
          Focused control (--ds-focus-ring)
        </button>
        <TokenRow token="--ds-focus-ring" />
      </Section>
    </div>
  );
}

/** A tile demonstrating an arbitrary radius token. */
function RadiusSample({ token }: { token: string }) {
  const radiusVar = { '--sample-r': `var(${token})` } as CSSProperties;
  return (
    <div className="flex flex-col gap-2">
      <div
        aria-hidden="true"
        data-radius-sample={token}
        className="h-14 rounded-(--sample-r) border border-[var(--ds-border)] bg-[var(--ds-surface-2)]"
        // eslint-disable-next-line no-restricted-syntax -- CSS custom property bridge: arbitrary radius token, not a literal value
        style={radiusVar}
      />
      <code className="font-mono text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {token}
      </code>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="m-0 font-serif text-[length:var(--ds-text-2xl)] font-semibold tracking-[var(--ds-tracking-snug)]">
        {title}
      </h2>
      <Separator />
      {children}
    </section>
  );
}

function SwatchGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-5">
      {children}
    </div>
  );
}
