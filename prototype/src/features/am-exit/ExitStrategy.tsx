/**
 * ExitStrategy — Sale vs. refinance decision panel.
 *
 * Per design notes:
 *   - Radio button (Sale | Refinance)
 *   - Target date field (locked to 2030 for Bridgewater fixture)
 *   - Projected exit price at 4.5% cap rate
 *
 * Receives ExitStrategy from the AMExitProjection — no role branching.
 * The radio is display-only in the prototype (read state from projection).
 *
 * ── DS conformance (REA-71) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / CardHeader /
 * CardContent / MetricTile). The numeric exit metrics render through MetricTile;
 * the date/strategy tiles are token-styled wrappers (MetricTile only renders
 * money/percent/ratio figures). The strategy selector stays a bespoke radio
 * group (the DS barrel exports no RadioGroup yet) but is fully tokenized. The
 * section heading is a native <h4 data-slot="card-title"> to preserve the
 * heading role (REA-50).
 */
import {
  Card,
  CardContent,
  CardHeader,
  MetricTile,
} from '@rede/design-system';
import { type ExitStrategy as ExitStrategyType } from '@/schemas/AssetManagement';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

// ── Strategy option ───────────────────────────────────────────────────────────

function StrategyOption({
  value,
  label,
  description,
  isSelected,
}: {
  value: string;
  label: string;
  description: string;
  isSelected: boolean;
}) {
  return (
    <label
      style={{
        ...styles.strategyOption,
        ...(isSelected ? styles.strategyOptionSelected : {}),
      }}
    >
      <input
        type="radio"
        name="exit-strategy"
        value={value}
        checked={isSelected}
        readOnly
        style={styles.radioInput}
        aria-label={label}
      />
      <div style={styles.strategyLabel}>
        <span style={styles.strategyLabelText}>{label}</span>
        <span style={styles.strategyDescription}>{description}</span>
      </div>
    </label>
  );
}

// ── Token-valued metric cell (for non-numeric / highlight values) ─────────────

function TextMetricCell({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div style={styles.metricCell}>
      <span style={styles.metricLabel}>{label}</span>
      <span
        style={{
          ...styles.metricValue,
          ...(highlight
            ? { color: 'var(--color-success)', fontSize: 'var(--font-size-lg)' }
            : {}),
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface ExitStrategyProps {
  strategy: ExitStrategyType;
}

export function ExitStrategy({ strategy }: ExitStrategyProps) {
  return (
    <Card style={styles.root}>
      <CardHeader style={styles.cardHeader}>
        <h4 data-slot="card-title" style={styles.sectionTitle}>
          Exit Strategy
        </h4>
      </CardHeader>

      <CardContent style={styles.cardContent}>
        {/* ── Strategy selector (display-only) ── */}
        <div style={styles.strategyRow}>
          <StrategyOption
            value="sale"
            label="Sale"
            description="Sell at stabilized value to a new buyer"
            isSelected={strategy.selectedStrategy === 'sale'}
          />
          <StrategyOption
            value="refinance"
            label="Refinance"
            description="Cash-out refinance to return equity; hold long-term"
            isSelected={strategy.selectedStrategy === 'refinance'}
          />
        </div>

        {/* ── Exit metrics ── */}
        <div style={styles.metricsGrid} className="grid [grid-template-columns:repeat(auto-fill,minmax(160px,1fr))]">
          {/* Projected exit price — highlighted (success + larger figure). */}
          <div style={styles.metricCell} data-highlight="true">
            <MetricTile
              label="Projected Exit Price"
              value={strategy.projectedExitPrice}
              kind="money"
              className="[&>[data-slot=money-figure]]:text-[length:var(--font-size-lg)] [&>[data-slot=money-figure]]:text-[var(--color-success)]"
            />
          </div>
          <div style={styles.metricCell}>
            <MetricTile
              label="Exit Cap Rate"
              value={strategy.exitCapRate * 100}
              kind="percent"
              fractionDigits={1}
            />
          </div>
          <TextMetricCell
            label="Target Exit Date"
            value={fmtDate(strategy.targetExitDate)}
          />
          <TextMetricCell
            label="Strategy"
            value={strategy.selectedStrategy === 'sale' ? 'Sale' : 'Refinance'}
          />
        </div>

        {/* ── Notes ── */}
        {strategy.notes && (
          <div style={styles.notesBox}>
            <p style={styles.notesLabel}>Notes</p>
            <p style={styles.notesText}>{strategy.notes}</p>
          </div>
        )}

        {/* ── Lock notice (prototype) ── */}
        <div style={styles.lockNotice}>
          <span style={styles.lockIcon}>&#128274;</span>
          <span>
            Exit strategy is locked to the base-case SDA model for Bridgewater Flats.
            Changes require Sponsor approval.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  cardHeader: {
    padding: 0,
  },
  cardContent: {
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-xs)',
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  strategyRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 'var(--spacing-md)',
  },
  strategyOption: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-md)',
    border: '2px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    cursor: 'default',
    background: 'var(--color-surface-2)',
  },
  strategyOptionSelected: {
    borderColor: 'var(--color-accent)',
    background: 'color-mix(in srgb, var(--color-accent) 5%, var(--color-surface))',
  },
  radioInput: {
    flexShrink: 0,
    marginTop: 'var(--spacing-2xs)',
    accentColor: 'var(--color-accent)',
  },
  strategyLabel: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
  },
  strategyLabelText: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
  },
  strategyDescription: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    lineHeight: 1.4,
  },
  metricsGrid: {
    gap: 'var(--spacing-sm)',
  },
  metricCell: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
  },
  metricLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  metricValue: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  notesBox: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
  },
  notesLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
    margin: '0 0 var(--spacing-xs)',
  },
  notesText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5,
    margin: 0,
  },
  lockNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-xs)',
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
  },
  lockIcon: {
    fontSize: 'var(--font-size-sm)',
    flexShrink: 0,
  },
} as const;
