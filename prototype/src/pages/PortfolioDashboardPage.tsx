import { Inbox, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  PageHeader,
  MetricTile,
  DealSummaryCard,
  DealsDataTable,
  EmptyState,
} from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { useTheme } from '@/context/ThemeContext';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { projectDeal } from '@/lib/projectDeal';
import { toDealSeed } from '@/lib/toDealSeed';
import { type Deal } from '@/schemas/Deal';

async function fetchDeals(): Promise<Deal[]> {
  const res = await fetch('/api/deals');
  if (!res.ok) throw new Error(`GET /api/deals failed: ${res.status}`);
  return res.json() as Promise<Deal[]>;
}

export function PortfolioDashboardPage() {
  const { viewer } = usePersona();
  const { resolved } = useTheme();

  const { data: rawDeals, isPending, isError } = useQuery({
    queryKey: ['deals'],
    queryFn: fetchDeals,
  });

  const projectedDeals = (rawDeals ?? []).map((d) => ({
    seed: toDealSeed(projectDeal(d, viewer), d.currentStage),
    projected: projectDeal(d, viewer),
  }));

  const dealSeeds = projectedDeals.map((p) => p.seed);

  // Portfolio-level aggregates — all derived from the projection, no role branching.
  // targetEquityRaise is undefined for non-sponsors (projection filters it out);
  // capitalCommitments is empty for non-sponsors. MetricTile shows em-dash for undefined.
  const totalValue = projectedDeals.reduce(
    (sum, p) => sum + p.projected.acquisitionPrice,
    0,
  );
  const totalCapitalTarget = projectedDeals.reduce(
    (sum, p) => sum + (p.projected.targetEquityRaise ?? 0),
    0,
  );
  const totalCommitted = projectedDeals.reduce(
    (sum, p) =>
      sum + p.projected.capitalCommitments.reduce((s, c) => s + c.committedAmount, 0),
    0,
  );

  return (
    <div
      data-ds-root
      data-theme={resolved}
      className="min-h-screen bg-[var(--ds-bg)] text-[var(--ds-text)] font-[var(--ds-font-sans)]"
    >
      <div className="mx-auto max-w-6xl px-[var(--ds-space-6)] py-[var(--ds-space-8)]">
        <div className="mb-[var(--ds-space-8)] flex items-start justify-between gap-[var(--ds-space-4)]">
          <PageHeader
            title="Portfolio"
            description={`${rawDeals?.length ?? 0} deal${rawDeals?.length === 1 ? '' : 's'} in the pipeline`}
          />
          <ThemeSwitcher />
        </div>

        {/* Summary metrics strip */}
        <div className="mb-[var(--ds-space-8)] grid grid-cols-1 gap-[var(--ds-space-4)] sm:grid-cols-3">
          <MetricTile label="Total Value" value={totalValue} compact />
          <MetricTile label="Capital Target" value={totalCapitalTarget || undefined} compact />
          <MetricTile label="Committed" value={totalCommitted || undefined} compact />
        </div>

        {isPending ? (
          <EmptyState
            icon={<Inbox aria-hidden />}
            title="Loading portfolio…"
            description="Fetching your deals."
          />
        ) : isError ? (
          <EmptyState
            icon={<AlertCircle aria-hidden />}
            title="Could not load deals"
            description="There was a problem fetching your portfolio. Please try again."
          />
        ) : (
          <>
            {/* Deal cards grid — shows KPIs, status, and parties (PartyAvatar via DealSummaryCard) */}
            {dealSeeds.length > 0 && (
              <div className="mb-[var(--ds-space-8)] grid grid-cols-1 gap-[var(--ds-space-4)] sm:grid-cols-2 lg:grid-cols-3">
                {dealSeeds.map((seed) => (
                  <DealSummaryCard key={seed.id} deal={seed} />
                ))}
              </div>
            )}

            {/* Compact table view for quick stage/financials scanning */}
            <DealsDataTable deals={dealSeeds} />
          </>
        )}
      </div>
    </div>
  );
}
