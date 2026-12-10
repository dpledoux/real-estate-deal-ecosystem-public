import type { ReactNode } from 'react';

import { Swatch } from '@/components/Swatch';
import { Specimen } from '@/components/Specimen';
import { ElevationSample, SpacingSample } from '@/components/TokenSamples';
import { DoDont } from '@/components/DoDont';
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/card';
import { Separator } from '@/ui/separator';
import {
  ACCENT_TOKENS,
  ELEVATION_TOKENS,
  PERSONA_TOKENS,
  SANS_SCALE,
  SEMANTIC_TOKENS,
  SERIF_SCALE,
  SPACING_TOKENS,
} from '@/tokens';

/**
 * Style Guide (Overview) — the front door of the gallery. States the visual
 * language thesis, then renders the foundational pillars (typeface + scale,
 * color + persona palette, elevation, spacing rhythm) live from the tokens.ts
 * catalog, and closes with do/don't guidance. Every value resolves from the
 * active [data-ds-root] theme; toggle the sidebar to watch them respond.
 */
export function Overview() {
  return (
    <div data-ds-overview className="flex flex-col gap-12">
      <ThesisSection />
      <TypographySection />
      <ColorSection />
      <ElevationSection />
      <SpacingSection />
      <DoDontSection />
    </div>
  );
}

/* ---------------------------------------------------------------- Thesis */

const PRINCIPLES = [
  {
    title: 'Expensive',
    body: 'Diffuse multi-stop elevation, generous spacing, and a restrained palette. Nothing shouts; everything feels considered.',
  },
  {
    title: 'Dignified',
    body: 'A Fraunces serif voice for headings paired with Inter for clear, legible figures. Editorial, never decorative.',
  },
  {
    title: 'Trustworthy',
    body: 'Warm parchment surfaces, calm terracotta accent, and per-persona color so every party reads their own lane at a glance.',
  },
] as const;

function ThesisSection() {
  return (
    <header className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-serif text-[length:var(--ds-text-4xl)] font-semibold tracking-[var(--ds-tracking-tight)]">
          A refined foundation
        </h1>
        <p className="m-0 max-w-[60ch] text-[length:var(--ds-text-lg)] text-[var(--ds-text-muted)]">
          The Deal Hub design language is{' '}
          <strong className="text-[var(--ds-text)]">expensive</strong>,{' '}
          <strong className="text-[var(--ds-text)]">dignified</strong>, and{' '}
          <strong className="text-[var(--ds-text)]">trustworthy</strong> — a
          parchment-and-terracotta system built for high-stakes real-estate
          deals where five personas coordinate in one room. Every primitive is
          shadcn, themed entirely from the token catalog. Switch the theme in
          the sidebar to watch the whole surface respond.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {PRINCIPLES.map((p) => (
          <Card key={p.title} data-testid="overview-card">
            <CardHeader>
              <CardTitle className="font-serif text-[length:var(--ds-text-xl)] tracking-[var(--ds-tracking-snug)]">
                {p.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
              {p.body}
            </CardContent>
          </Card>
        ))}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ Typography */

function TypographySection() {
  return (
    <Section
      title="Typeface & type scale"
      lede="Fraunces carries the dignified display voice; Inter handles every figure, label, and table cell. Sizes and tracking come from the invariant scale, identical in both themes."
    >
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <SubLabel>Fraunces — serif display</SubLabel>
          {SERIF_SCALE.map((s) => (
            <Specimen
              key={s.token}
              family="serif"
              sizeToken={s.token}
              trackingToken={s.tracking}
              label={s.label}
            />
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <SubLabel>Inter — text / UI</SubLabel>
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
        </div>
      </div>
    </Section>
  );
}

/* ----------------------------------------------------------------- Color */

function ColorSection() {
  return (
    <Section
      title="Color & persona palette"
      lede="A restrained terracotta accent anchors the system; semantic tones signal state; and six persona colors give sponsor, investor, broker, lender, attorney, and title their own identity."
    >
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <SubLabel>Accent</SubLabel>
          <SwatchGrid>
            {ACCENT_TOKENS.map((t) => (
              <Swatch key={t} token={t} label={t} />
            ))}
          </SwatchGrid>
        </div>
        <div className="flex flex-col gap-3">
          <SubLabel>Persona accents</SubLabel>
          <SwatchGrid>
            {PERSONA_TOKENS.map((p) => (
              <Swatch key={p.id} token={p.token} label={p.id} />
            ))}
          </SwatchGrid>
        </div>
        <div className="flex flex-col gap-3">
          <SubLabel>Semantic</SubLabel>
          <SwatchGrid>
            {SEMANTIC_TOKENS.map((s) => (
              <Swatch key={s.id} token={s.token} label={s.id} />
            ))}
          </SwatchGrid>
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------- Elevation */

function ElevationSection() {
  return (
    <Section
      title="Elevation"
      lede="Three diffuse, multi-stop shadows — resting, lifted, and floating. The softness is what reads as expensive; flat hard shadows are avoided everywhere."
    >
      <SwatchGrid>
        {ELEVATION_TOKENS.map((t) => (
          <ElevationSample key={t} token={t} />
        ))}
      </SwatchGrid>
    </Section>
  );
}

/* ------------------------------------------------------------- Spacing */

function SpacingSection() {
  return (
    <Section
      title="Spacing rhythm"
      lede="A 4px base scale drives every gap, pad, and margin. Consistent rhythm is what lets dense deal data breathe without feeling cramped."
    >
      <div className="flex flex-col gap-2">
        {SPACING_TOKENS.map((t) => (
          <SpacingSample key={t} token={t} />
        ))}
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------- Do / Don't */

function DoDontSection() {
  return (
    <Section
      title="Do & Don't"
      lede="Apply the system with intent. These pairs capture the decisions that most often drift."
    >
      <div className="flex flex-col gap-6">
        <DoDont
          topic="elevation"
          doText="Reach for the diffuse shadow tokens (shadow-1 → shadow-3) to lift surfaces. Let the softness do the work."
          dontText="Hand-roll a hard, single-stop drop shadow. It reads cheap and breaks the expensive feel."
        />
        <DoDont
          topic="persona-color"
          doText="Use the persona token for a party's identity so each lane is instantly legible across the deal."
          dontText="Repurpose a persona color for unrelated state. Persona color means a person, never a status."
        />
        <DoDont
          topic="typeface"
          doText="Set headings in Fraunces and all figures, labels, and tables in Inter for clarity."
          dontText="Set long body copy or dense numeric tables in the serif. Legibility suffers at small sizes."
        />
        <DoDont
          topic="spacing"
          doText="Compose layout from the 4px spacing scale utilities so rhythm stays consistent."
          dontText="Inline an arbitrary pixel gap to nudge spacing. If the scale feels wrong, fix the scale."
        />
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- layout */

function Section({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-serif text-[length:var(--ds-text-2xl)] font-semibold tracking-[var(--ds-tracking-snug)]">
          {title}
        </h2>
        <p className="m-0 max-w-[68ch] text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
          {lede}
        </p>
      </div>
      <Separator />
      {children}
    </section>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return (
    <span className="text-[length:var(--ds-text-xs)] font-semibold tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
      {children}
    </span>
  );
}

function SwatchGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-5">
      {children}
    </div>
  );
}
