/**
 * CapitalWaterfall — Capital stack Sources & Uses display.
 *
 * Shows the capital structure in a two-column layout: Sources (loan + equity)
 * on the left and Uses (acquisition + capex + reserves) on the right.
 * A stacked bar visualizes the % breakdown of Sources.
 *
 * Role filtering is pre-applied by projectDealForUnderwriting — this
 * component renders what it receives.
 *
 * ── DS conformance (REA-50) ──────────────────────────────────────────────────
 * Chrome is built on design-system primitives (Card / Badge / MoneyFigure) so
 * the visual language is owned by `@rede/design-system`, not hand-rolled here.
 * The only inline-style geometry that remains is the stacked-bar residual:
 *   - segment WIDTHS are computed data (`${pct}%`) — not a design literal,
 *   - segment BACKGROUNDS use persona tokens (`var(--color-lender|sponsor|investor)`).
 * Everything else (fonts, weights, gaps) references DS tokens via CSS vars.
 */
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  Badge,
  MoneyFigure,
} from '@rede/design-system';
import { formatMoney, formatPercent } from '@/lib/format';
import { type UnderwritingProjection } from '@/lib/projectDealForUnderwriting';
import { type Party } from '@/schemas/Party';

// ── Props ────────────────────────────────────────────────────────────────────

export interface CapitalWaterfallProps {
  projection: UnderwritingProjection;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Row/legend share-of-total percentage. Preserves 1-decimal precision. */
function ratioPct(part: number, total: number): string {
  if (total === 0) return formatPercent(0, 1);
  return formatPercent((part / total) * 100, 1);
}

function resolvePartyName(partyId: string, parties: Party[]): string {
  return parties.find((p) => p.id === partyId)?.personName ?? 'LP Investor';
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface WaterfallRowProps {
  label: string;
  amount: number;
  total: number;
  sublabel?: string;
  isBold?: boolean;
  accentColor?: string;
}

function WaterfallRow({
  label,
  amount,
  total,
  sublabel,
  isBold = false,
  accentColor,
}: WaterfallRowProps) {
  return (
    <div
      style={{
        ...styles.row,
        ...(isBold ? styles.rowBold : {}),
      }}
    >
      <div style={styles.rowLabel}>
        {accentColor !== undefined && (
          <span
            style={{
              ...styles.rowAccentDot,
              background: accentColor,
            }}
          />
        )}
        <div>
          <span style={isBold ? styles.rowLabelTextBold : styles.rowLabelText}>
            {label}
          </span>
          {sublabel !== undefined && (
            <span style={styles.rowSublabel}> {sublabel}</span>
          )}
        </div>
      </div>
      <div style={styles.rowAmounts}>
        <MoneyFigure
          value={amount}
          compact
          className={isBold ? 'text-base font-bold' : 'text-sm'}
        />
        <span style={styles.rowPct}>{ratioPct(amount, total)}</span>
      </div>
    </div>
  );
}

interface StackedBarProps {
  segments: Array<{ label: string; amount: number; color: string }>;
  total: number;
}

function StackedBar({ segments, total }: StackedBarProps) {
  return (
    <div style={styles.stackedBar} role="img" aria-label="Capital stack visualization">
      {segments.map(({ label, amount, color }) => {
        const widthPct = total > 0 ? (amount / total) * 100 : 0;
        if (widthPct < 0.1) return null;
        return (
          <div
            key={label}
            data-testid="stack-segment"
            style={{
              ...styles.stackedBarSegment,
              // Residual inline-style geometry: width is computed DATA, not a
              // design literal; background is a persona DS token (CSS var).
              width: `${widthPct}%`,
              background: color,
            }}
            title={`${label}: ${formatMoney(amount, { compact: true })} (${ratioPct(
              amount,
              total,
            )})`}
          />
        );
      })}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function CapitalWaterfall({ projection }: CapitalWaterfallProps) {
  const { acquisitionPrice, sdaModel, capitalCommitments, lpEquityAggregate, parties } =
    projection;

  // ── Derive loan amount + interest rate from SDA inputs ────────────────────
  const latestVersion =
    sdaModel !== undefined
      ? [...sdaModel.versions].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )[0]
      : undefined;

  const ltvPct = latestVersion?.inputs.ltvPct ?? 0.65;
  const interestRate = latestVersion?.inputs.interestRatePct ?? 0.0475;
  const loanAmount = acquisitionPrice * ltvPct;

  // ── Derive equity amounts ─────────────────────────────────────────────────
  // Sponsor equity = acquisitionPrice − loanAmount − total LP equity
  // (Uses totalEquityRaise which comes from acquisitionPrice - loan for simplicity)
  const totalEquity = acquisitionPrice - loanAmount;

  // LP equity: sum of visible commitments, or aggregate if lender view
  let lpEquityAmount: number;
  if (lpEquityAggregate !== undefined) {
    lpEquityAmount = lpEquityAggregate;
  } else {
    lpEquityAmount = capitalCommitments.reduce(
      (sum, c) => sum + c.committedAmount,
      0,
    );
  }

  const sponsorEquityAmount = Math.max(0, totalEquity - lpEquityAmount);

  // ── Sources ───────────────────────────────────────────────────────────────
  const totalSources = loanAmount + sponsorEquityAmount + lpEquityAmount;

  // ── Uses ──────────────────────────────────────────────────────────────────
  // Capex: read directly from SDA inputs (explicitly modeled; defaults to 0).
  // When capex is funded from post-close operations rather than the initial
  // capital raise, this field is 0 — which keeps sources == uses.
  const capexBudget = latestVersion?.inputs.capexBudget ?? 0;

  // Working capital reserve: whatever is left after acquisition and capex,
  // capped so uses never exceed sources (avoids a forced imbalance display).
  const workingCapitalReserve = Math.max(
    0,
    totalSources - acquisitionPrice - capexBudget,
  );

  // Closing costs / soft costs: included only if sources exceed acquisition + capex + WC.
  // With the above derivation this will always be 0; kept for forward-compatibility.
  const otherClosingCosts = Math.max(
    0,
    totalSources - acquisitionPrice - capexBudget - workingCapitalReserve,
  );

  const totalUses =
    acquisitionPrice + capexBudget + workingCapitalReserve + otherClosingCosts;

  // ── Stack bar segments ────────────────────────────────────────────────────
  const stackSegments = [
    { label: 'Senior Loan', amount: loanAmount, color: 'var(--color-lender)' },
    { label: 'Sponsor Equity', amount: sponsorEquityAmount, color: 'var(--color-sponsor)' },
    { label: 'LP Equity', amount: lpEquityAmount, color: 'var(--color-investor)' },
  ];

  // Sponsor party names
  const sponsorParties = parties.filter((p) => p.role === 'sponsor');
  const sponsorLabel =
    sponsorParties.length > 0
      ? sponsorParties.map((p) => p.firmName).join(' + ')
      : 'Sponsor';

  const isBalanced = totalSources === totalUses;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader
        className="flex flex-row items-baseline justify-between gap-[var(--ds-space-4)] border-b px-[var(--ds-space-6)] py-[var(--ds-space-4)]"
      >
        <h3 data-slot="card-title" className="leading-none font-semibold">Capital Structure</h3>
        <CardDescription>Sources &amp; Uses</CardDescription>
      </CardHeader>

      {/* Stacked bar */}
      <CardContent
        className="flex flex-col gap-[var(--ds-space-2)] border-b px-[var(--ds-space-6)] py-[var(--ds-space-4)]"
      >
        <StackedBar segments={stackSegments} total={totalSources} />
        <div style={styles.barLegend}>
          {stackSegments.map(({ label, color, amount }) => (
            <div key={label} style={styles.legendItem}>
              <span style={{ ...styles.legendDot, background: color }} />
              <span style={styles.legendLabel}>{label}</span>
              <span style={styles.legendAmount}>{ratioPct(amount, totalSources)}</span>
            </div>
          ))}
        </div>
      </CardContent>

      {/* Two-column layout */}
      <CardContent className="px-0">
        <div data-testid="waterfall-columns" style={styles.columns}>
          {/* ── Sources ── */}
          <div style={styles.column}>
            <h4 style={styles.columnTitle}>Sources</h4>

            <WaterfallRow
              label="Senior Loan"
              sublabel={`@ ${formatPercent(interestRate * 100, 2)}`}
              amount={loanAmount}
              total={totalSources}
              accentColor="var(--color-lender)"
            />

            {/* Sponsor equity — show if not lender view (lender gets only aggregate) */}
            {lpEquityAggregate === undefined && (
              <WaterfallRow
                label={`Sponsor Equity`}
                sublabel={sponsorLabel}
                amount={sponsorEquityAmount}
                total={totalSources}
                accentColor="var(--color-sponsor)"
              />
            )}

            {/* LP equity — aggregate line for lender, or split by commitment */}
            {lpEquityAggregate !== undefined ? (
              <WaterfallRow
                label="Total Equity"
                sublabel="(Sponsor + LP combined)"
                amount={totalEquity}
                total={totalSources}
                accentColor="var(--color-investor)"
              />
            ) : capitalCommitments.length > 0 ? (
              <>
                {capitalCommitments.map((c) => (
                  <WaterfallRow
                    key={c.id}
                    label={resolvePartyName(c.lpPartyId, parties)}
                    amount={c.committedAmount}
                    total={totalSources}
                    accentColor="var(--color-investor)"
                  />
                ))}
                {lpEquityAmount > 0 && capitalCommitments.length > 1 && (
                  <WaterfallRow
                    label="Total LP Equity"
                    amount={lpEquityAmount}
                    total={totalSources}
                    isBold
                  />
                )}
              </>
            ) : (
              lpEquityAmount > 0 && (
                <WaterfallRow
                  label="LP Equity"
                  amount={lpEquityAmount}
                  total={totalSources}
                  accentColor="var(--color-investor)"
                />
              )
            )}

            <div style={styles.totalSeparator} />
            <WaterfallRow
              label="Total Sources"
              amount={totalSources}
              total={totalSources}
              isBold
            />
          </div>

          {/* ── Divider ── */}
          <div style={styles.columnDivider} />

          {/* ── Uses ── */}
          <div style={styles.column}>
            <h4 style={styles.columnTitle}>Uses</h4>

            <WaterfallRow
              label="Acquisition Price"
              amount={acquisitionPrice}
              total={totalUses}
            />
            <WaterfallRow
              label="Capex Budget"
              sublabel="(est. value-add)"
              amount={capexBudget}
              total={totalUses}
            />
            <WaterfallRow
              label="Working Capital Reserve"
              amount={workingCapitalReserve}
              total={totalUses}
            />
            {otherClosingCosts > 0 && (
              <WaterfallRow
                label="Closing / Soft Costs"
                amount={otherClosingCosts}
                total={totalUses}
              />
            )}

            <div style={styles.totalSeparator} />
            <WaterfallRow
              label="Total Uses"
              amount={totalUses}
              total={totalUses}
              isBold
            />
          </div>
        </div>
      </CardContent>

      {/* Sources == Uses sanity footer */}
      <CardFooter
        className="gap-[var(--ds-space-2)] border-t bg-[var(--ds-surface-2)] px-[var(--ds-space-6)] py-[var(--ds-space-2)]"
      >
        <span style={styles.sanityText}>
          Sources: <MoneyFigure value={totalSources} className="text-sm" /> &nbsp;&mdash;&nbsp;
          Uses: <MoneyFigure value={totalUses} className="text-sm" />
        </span>
        {isBalanced ? (
          <Badge tone="success">&#10003; balanced</Badge>
        ) : (
          <Badge tone="warn">
            delta {formatMoney(Math.abs(totalSources - totalUses), { compact: true })}
          </Badge>
        )}
      </CardFooter>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// Remaining inline styles cover layout/legend/row geometry. All design-sensitive
// values reference DS tokens (CSS vars) — no raw px / hex literals.

const styles = {
  stackedBar: {
    height: 'var(--ds-space-4)',
    borderRadius: 'var(--radius-xs)',
    overflow: 'hidden',
    display: 'flex',
    background: 'var(--color-surface-3)',
  },
  stackedBarSegment: {
    height: '100%',
    transition: 'width var(--duration-mid)',
  },
  barLegend: {
    display: 'flex',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--ds-space-1)',
  },
  legendDot: {
    width: 'var(--space-2)',
    height: 'var(--space-2)',
    borderRadius: '50%',
    flexShrink: 0,
  },
  legendLabel: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-muted)',
  },
  legendAmount: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-dim)',
  },
  columns: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    gap: 0,
  },
  column: {
    padding: 'var(--spacing-md) var(--spacing-lg)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--ds-space-1)',
  },
  columnTitle: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text-muted)',
    margin: '0 0 var(--spacing-sm)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  columnDivider: {
    width: '1px',
    background: 'var(--color-border)',
    margin: 'var(--spacing-md) 0',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-sm)',
    padding: 'var(--ds-space-1) 0',
    borderBottom: '1px solid var(--color-border-soft)',
  },
  rowBold: {
    paddingTop: 'var(--spacing-xs)',
  },
  rowLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-2)',
    minWidth: 0,
    flex: 1,
  },
  rowAccentDot: {
    width: 'var(--space-2)',
    height: 'var(--space-2)',
    borderRadius: '50%',
    flexShrink: 0,
  },
  rowLabelText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
  },
  rowLabelTextBold: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
  },
  rowSublabel: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-dim)',
  },
  rowAmounts: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexShrink: 0,
  },
  rowPct: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-dim)',
    minWidth: '38px',
    textAlign: 'right' as const,
  },
  totalSeparator: {
    height: '1px',
    background: 'var(--color-border)',
    margin: 'var(--spacing-xs) 0',
  },
  sanityText: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-dim)',
  },
} as const;
