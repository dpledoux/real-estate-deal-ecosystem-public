import { Inbox } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/table';
import { cn } from '@/lib/utils';
import { DEAL_STAGE_LABEL, type DealSeed } from './mock-data';
import { MoneyFigure } from './MoneyFigure';
import { StatusPill } from './StatusPill';
import { EmptyState } from './EmptyState';

export interface DealsDataTableProps {
  deals: DealSeed[];
  className?: string;
}

/**
 * DealsDataTable (REA-8) — a static (non-TanStack) Table preset for a deal
 * pipeline: deal/market, stage, price, cap rate, DSCR, status. Empty input
 * renders the EmptyState rather than an empty table body.
 */
export function DealsDataTable({ deals, className }: DealsDataTableProps) {
  if (deals.length === 0) {
    return (
      <EmptyState
        icon={<Inbox aria-hidden />}
        title="No deals in the pipeline"
        description="When a deal is sourced it will appear here with its stage, financials, and status."
      />
    );
  }

  return (
    <div
      data-slot="deals-data-table"
      className={cn(
        'overflow-hidden rounded-[var(--ds-radius)] border bg-card',
        className,
      )}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Deal</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Cap Rate</TableHead>
            <TableHead className="text-right">DSCR</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {deals.map((deal) => (
            <TableRow key={deal.id} data-deal-row={deal.id}>
              <TableCell>
                <div className="flex max-w-[280px] flex-col">
                  <span className="truncate font-medium text-foreground">
                    {deal.name}
                  </span>
                  <span className="truncate text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
                    {deal.market}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-[var(--ds-text-muted)]">
                {DEAL_STAGE_LABEL[deal.stage]}
              </TableCell>
              <TableCell className="text-right">
                <MoneyFigure value={deal.financials.price} compact />
              </TableCell>
              <TableCell className="text-right">
                <MoneyFigure value={deal.financials.capRate} kind="percent" />
              </TableCell>
              <TableCell className="text-right">
                <MoneyFigure value={deal.financials.dscr} kind="ratio" />
              </TableCell>
              <TableCell>
                <StatusPill status={deal.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
