import type { ReactNode } from 'react';
import { Download, FileText, FolderOpen, Plus } from 'lucide-react';

import { Button } from '@/ui/button';
import { Separator } from '@/ui/separator';
import { Skeleton } from '@/ui/skeleton';
import {
  Card,
  CardContent,
  CardHeader,
} from '@/ui/card';
import {
  ALL_PARTIES,
  DEAL_BRIDGEWATER,
  DEAL_HARBOR,
  DEAL_LONG_NAME,
  DEAL_MISSING,
  DEAL_NEGATIVE_NOI,
  DEALS,
  DEAL_STAGE_IDS,
  DEAL_STAGE_LABEL,
  DEAL_STATUSES,
  DEAL_STATUS_LABEL,
  DOCUMENTS,
  PARTIES,
  PERSONA_IDS,
  PERSONA_LABEL,
} from '@/patterns/mock-data';
import { MoneyFigure } from '@/patterns/MoneyFigure';
import { StatusPill } from '@/patterns/StatusPill';
import { PersonaChip } from '@/patterns/PersonaChip';
import { PartyAvatar } from '@/patterns/PartyAvatar';
import { MetricTile } from '@/patterns/MetricTile';
import { DealSummaryCard } from '@/patterns/DealSummaryCard';
import { DocumentRow } from '@/patterns/DocumentRow';
import { DealStageTimeline } from '@/patterns/DealStageTimeline';
import { DealsDataTable } from '@/patterns/DealsDataTable';
import { EmptyState } from '@/patterns/EmptyState';
import { PageHeader } from '@/patterns/PageHeader';
import { MediaGrid, type MediaPhoto } from '@/patterns/MediaGrid';

/**
 * Real-estate Patterns gallery (REA-8). Composed domain blocks shown with their
 * edge-case variants and a per-persona row. Same idiom as FormsAndNav: local
 * Section/Row helpers, serif H1, `data-ds-patterns` root attribute, DS tokens
 * only. Light/dark flip is automatic via the shell toggle.
 */
export function Patterns() {
  return (
    <div data-ds-patterns className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 font-serif text-[length:var(--ds-text-3xl)] font-semibold tracking-[var(--ds-tracking-tight)]">
          Real-estate Patterns
        </h1>
        <p className="m-0 max-w-[60ch] text-[var(--ds-text-muted)]">
          Opinionated domain blocks composed from the primitive library —
          deals, financials, parties, documents, and lifecycle. Every value
          flows from realistic mock data; toggle the theme to confirm polish in
          light and dark.
        </p>
      </header>

      <PageHeaderSection />
      <DealSummaryCardSection />
      <MetricTileSection />
      <MoneyFigureSection />
      <StatusPillSection />
      <PersonaChipSection />
      <PartyAvatarSection />
      <DealStageTimelineSection />
      <DocumentRowSection />
      <DealsDataTableSection />
      <EmptyStateSection />
      <MediaGridSection />
      <LoadingStateSection />
    </div>
  );
}

/* ------------------------------------------------------------ LoadingState */

function LoadingStateSection() {
  return (
    <Section title="Loading state">
      <Card className="w-96">
        <CardHeader>
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </CardContent>
      </Card>
    </Section>
  );
}

/* ------------------------------------------------------------- PageHeader */

function PageHeaderSection() {
  return (
    <Section title="PageHeader / Toolbar">
      <PageHeader
        title="Bridgewater Flats"
        description="Multifamily acquisition · 248 units · New Orleans, LA"
        breadcrumbs={[
          { label: 'Deals', href: '#' },
          { label: 'Pipeline', href: '#' },
          { label: 'Bridgewater Flats' },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download /> Export
            </Button>
            <Button size="sm">
              <Plus /> New task
            </Button>
          </>
        }
      />
    </Section>
  );
}

/* -------------------------------------------------------- DealSummaryCard */

function DealSummaryCardSection() {
  return (
    <Section title="DealSummaryCard">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DealSummaryCard deal={DEAL_BRIDGEWATER} />
        <DealSummaryCard deal={DEAL_HARBOR} />
        {/* Edge: very long name + address truncates with tooltip */}
        <DealSummaryCard deal={DEAL_LONG_NAME} />
        {/* Edge: negative NOI + zero cap rate */}
        <DealSummaryCard deal={DEAL_NEGATIVE_NOI} />
        {/* Edge: missing financials + no parties → em-dash, no NaN */}
        <DealSummaryCard deal={DEAL_MISSING} />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------- MetricTile */

function MetricTileSection() {
  const f = DEAL_BRIDGEWATER.financials;
  return (
    <Section title="MetricTile / KPI">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile label="Price" value={f.price} compact />
        <MetricTile label="NOI" value={f.noi} compact />
        <MetricTile label="Cap Rate" value={f.capRate} kind="percent" />
        <MetricTile label="IRR" value={f.irr} kind="percent" />
        <MetricTile label="LTV" value={f.ltv} kind="percent" fractionDigits={0} />
        <MetricTile label="DSCR" value={f.dscr} kind="ratio" />
      </div>
      <Row>
        {/* Edge: missing value → em-dash */}
        <MetricTile label="Cap Rate (missing)" value={null} kind="percent" />
        {/* Edge: negative NOI */}
        <MetricTile label="NOI (negative)" value={-184_300} compact />
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------ MoneyFigure */

function MoneyFigureSection() {
  return (
    <Section title="MoneyFigure & formatters">
      <Row>
        <Cell label="Full">
          <MoneyFigure value={31_450_000} />
        </Cell>
        <Cell label="Compact">
          <MoneyFigure value={31_450_000} compact />
        </Cell>
        <Cell label="Negative">
          <MoneyFigure value={-184_300} compact />
        </Cell>
        <Cell label="Zero">
          <MoneyFigure value={0} />
        </Cell>
        <Cell label="Null">
          <MoneyFigure value={null} />
        </Cell>
        <Cell label="Percent">
          <MoneyFigure value={6.95} kind="percent" />
        </Cell>
        <Cell label="Ratio (DSCR)">
          <MoneyFigure value={1.42} kind="ratio" />
        </Cell>
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------- StatusPill */

function StatusPillSection() {
  return (
    <Section title="StatusPill">
      <Row>
        {DEAL_STATUSES.map((status) => (
          <StatusPill key={status} status={status} />
        ))}
      </Row>
      <p className="m-0 text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {DEAL_STATUSES.map((s) => DEAL_STATUS_LABEL[s]).join(' · ')}
      </p>
    </Section>
  );
}

/* ------------------------------------------------------------ PersonaChip */

function PersonaChipSection() {
  return (
    <Section title="PersonaChip — all six personas">
      <Row>
        {PERSONA_IDS.map((persona) => (
          <PersonaChip key={persona} persona={persona} />
        ))}
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------ PartyAvatar */

function PartyAvatarSection() {
  return (
    <Section title="PartyAvatar — persona ring + initials">
      <Row>
        {ALL_PARTIES.map((party) => (
          <div key={party.id} className="flex flex-col items-center gap-2">
            <PartyAvatar party={party} size="lg" />
            <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
              {PERSONA_LABEL[party.persona]}
            </span>
          </div>
        ))}
      </Row>
    </Section>
  );
}

/* -------------------------------------------------------- DealStageTimeline */

function DealStageTimelineSection() {
  return (
    <Section title="DealStageTimeline">
      <div className="flex flex-col gap-8">
        {DEAL_STAGE_IDS.map((stage) => (
          <div key={stage} className="flex flex-col gap-2">
            <span className="text-[length:var(--ds-text-xs)] tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
              Current: {DEAL_STAGE_LABEL[stage]}
            </span>
            <DealStageTimeline current={stage} />
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ DocumentRow */

function DocumentRowSection() {
  return (
    <Section title="DocumentRow">
      <div className="flex max-w-2xl flex-col gap-2">
        {DOCUMENTS.map((doc) => (
          <DocumentRow key={doc.id} doc={doc} />
        ))}
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------- DealsDataTable */

function DealsDataTableSection() {
  return (
    <Section title="DealsDataTable">
      <DealsDataTable deals={DEALS} />
      <span className="text-[length:var(--ds-text-xs)] tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
        Empty state
      </span>
      <DealsDataTable deals={[]} />
    </Section>
  );
}

/* -------------------------------------------------------------- EmptyState */

function EmptyStateSection() {
  return (
    <Section title="EmptyState">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EmptyState
          icon={<FolderOpen aria-hidden />}
          title="No documents uploaded"
          description="Offering memoranda, pro formas, and legal exhibits will appear here once shared."
          action={
            <Button size="sm">
              <Plus /> Upload document
            </Button>
          }
        />
        <EmptyState
          icon={<FileText aria-hidden />}
          title="No active deals"
          description="Source a deal to start the lifecycle."
        />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------- MediaGrid */

function placeholder(fill: string): string {
  return `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><rect width='16' height='9' fill='${fill}'/></svg>`;
}

const MEDIA_PHOTOS: MediaPhoto[] = [
  { id: 'p1', src: placeholder('tan'), alt: 'Building exterior — north elevation' },
  { id: 'p2', src: placeholder('rosybrown'), alt: 'Common area lobby' },
  { id: 'p3', src: placeholder('peru'), alt: '1-BR apartment, unit 4A' },
  { id: 'p4', src: placeholder('sienna'), alt: 'Unit kitchen, renovated 2024' },
  { id: 'p5', src: placeholder('chocolate'), alt: 'Rooftop amenity deck' },
  { id: 'p6', src: placeholder('wheat'), alt: 'Parking structure, level B1' },
];

function MediaGridSection() {
  return (
    <Section title="MediaGrid — property photos">
      <p className="m-0 text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        Loaded (3-column default, item 5 shows broken-src fallback)
      </p>
      <MediaGrid photos={MEDIA_PHOTOS} aria-label="Bridgewater Flats property photos" />

      <p className="mt-2 m-0 text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        Loading skeleton (columns=4)
      </p>
      <MediaGrid photos={[]} loading columns={4} aria-label="Loading property photos" />

      <p className="mt-2 m-0 text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        Empty state
      </p>
      <MediaGrid photos={[]} aria-label="No property photos yet" />
    </Section>
  );
}

/* ---------------------------------------------------------------- layout */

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

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-4">{children}</div>;
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Showcase parties referenced by tests for per-persona coverage. */
export const PATTERN_PERSONA_PARTIES = PARTIES;
