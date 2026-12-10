import {
  Card,
  CardContent,
  CardHeader,
} from '@/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/ui/tooltip';
import { AvatarGroup } from '@/ui/avatar';
import { cn } from '@/lib/utils';
import type { DealSeed } from './mock-data';
import { StatusPill } from './StatusPill';
import { MetricTile } from './MetricTile';
import { PartyAvatar } from './PartyAvatar';

export interface DealSummaryCardProps {
  deal: DealSeed;
  className?: string;
}

/**
 * DealSummaryCard (REA-8) — the headline deal block: name + address + status,
 * a KPI strip (price / cap rate / IRR / DSCR), and the party roster. Long names
 * and addresses truncate and reveal the full text via Tooltip.
 */
export function DealSummaryCard({ deal, className }: DealSummaryCardProps) {
  const { financials, parties } = deal;

  return (
    <TooltipProvider>
      <Card data-slot="deal-summary-card" className={cn('gap-4', className)}>
        <CardHeader>
          <div className="flex w-full min-w-0 items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="m-0 truncate font-serif text-[length:var(--ds-text-lg)] font-semibold tracking-[var(--ds-tracking-snug)]">
                    {deal.name}
                  </h3>
                </TooltipTrigger>
                <TooltipContent>{deal.name}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <p className="m-0 truncate text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
                    {deal.address}
                  </p>
                </TooltipTrigger>
                <TooltipContent>{deal.address}</TooltipContent>
              </Tooltip>
              <span className="truncate text-[length:var(--ds-text-xs)] text-[var(--ds-text-dim)]">
                {deal.assetType}
              </span>
            </div>
            <StatusPill status={deal.status} className="shrink-0" />
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <MetricTile label="Price" value={financials.price} compact />
            <MetricTile
              label="Cap Rate"
              value={financials.capRate}
              kind="percent"
            />
            <MetricTile label="IRR" value={financials.irr} kind="percent" />
            <MetricTile label="DSCR" value={financials.dscr} kind="ratio" />
          </div>

          {parties.length > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[length:var(--ds-text-xs)] tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
                Parties
              </span>
              <AvatarGroup>
                {parties.map((party) => (
                  <PartyAvatar key={party.id} party={party} size="sm" />
                ))}
              </AvatarGroup>
            </div>
          ) : (
            <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-dim)]">
              No parties assigned yet
            </span>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
