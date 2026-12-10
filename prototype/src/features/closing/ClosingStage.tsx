/**
 * ClosingStage — closing stage root component.
 *
 * Assembles:
 *   - ClosingChecklist (top — full-width)
 *   - LenderConditions + TitleStatus (side by side)
 *   - RecordingTracker (bottom — full-width)
 *
 * Calls projectDealForClosing() to get the role-filtered projection and passes
 * data down to sub-components. Blocking banners are computed here and rendered
 * at the top when conditions are not met.
 *
 * ── DS conformance (REA-60) ──────────────────────────────────────────────────
 * The no-access state is a DS <EmptyState>; the "Viewing as" chip is a DS
 * <PersonaChip>; the footer nav uses a DS <Button variant="ghost">. Blocking
 * banners are token-styled role="alert" surfaces (the DS has no Alert primitive
 * yet). The stage header keeps its native <h2> (a page title, not a card).
 */
import { useMemo } from 'react';
import { Button, PersonaChip, EmptyState } from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForClosing } from '@/lib/projectDealForClosing';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { ClosingChecklist } from './ClosingChecklist';
import { LenderConditions } from './LenderConditions';
import { TitleStatus } from './TitleStatus';
import { RecordingTracker } from './RecordingTracker';

// ── Persona label helper ──────────────────────────────────────────────────────

function resolvePersonaLabel(role: string): string {
  const labels: Record<string, string> = {
    sponsor: 'Sponsor / GP',
    lp: 'LP Investor',
    broker: 'Broker',
    lender: 'Lender',
    attorney: 'Attorney',
    title: 'Title',
  };
  return labels[role] ?? role;
}

// ── Blocking banner ───────────────────────────────────────────────────────────

function BlockingBanner({ message }: { message: string }) {
  return (
    <div style={styles.banner} role="alert">
      <span aria-hidden="true">&#9888;</span>
      {message}
    </div>
  );
}

// ── No-access state ───────────────────────────────────────────────────────────

function NoAccess({ reason }: { reason: string | undefined }) {
  return (
    <div style={styles.noAccessRoot}>
      <EmptyState
        icon={<span aria-hidden="true">&#128274;</span>}
        title="Closing Stage Not Available"
        description={reason ?? 'You do not have access to the Closing stage.'}
      />
    </div>
  );
}

// ── Days-to-close helper ──────────────────────────────────────────────────────

function daysUntilClosing(closingDate: string | undefined): number | null {
  if (!closingDate) return null;
  const now = new Date();
  const closing = new Date(closingDate);
  const diffMs = closing.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// ── Main component ────────────────────────────────────────────────────────────

export function ClosingStage() {
  const { viewer } = usePersona();

  const projection = useMemo(
    () => projectDealForClosing(bridgewaterFlats, viewer),
    [viewer],
  );

  if (!projection.hasAccess) {
    return <NoAccess reason={projection.noAccessReason} />;
  }

  // ── Blocking issue computation ────────────────────────────────────────────
  const blockedChecklistItems = projection.closingChecklist.filter(
    (c) => c.status === 'blocked',
  );
  const outstandingConditions = projection.lenderConditions.filter(
    (c) => c.status === 'outstanding' && !c.waived,
  );
  const unresolvedExceptions = projection.titleCommitment
    ? projection.titleCommitment.exceptions.filter(
        (ex) => ex.resolvedStatus === 'unresolved',
      )
    : [];

  const blockingBanners: string[] = [];
  if (blockedChecklistItems.length > 0) {
    blockingBanners.push(
      `${blockedChecklistItems.length} checklist item${blockedChecklistItems.length > 1 ? 's are' : ' is'} blocked — resolve before closing.`,
    );
  }
  if (outstandingConditions.length > 0) {
    blockingBanners.push(
      'Closing cannot proceed until all lender conditions are satisfied.',
    );
  }
  if (unresolvedExceptions.length > 0) {
    blockingBanners.push(
      `Title has ${unresolvedExceptions.length} unresolved exception${unresolvedExceptions.length > 1 ? 's' : ''} — must be waived or cleared.`,
    );
  }

  // ── Summary metrics ───────────────────────────────────────────────────────
  const checklistDone = projection.closingChecklist.filter(
    (c) => c.status === 'done',
  ).length;
  const checklistTotal = projection.closingChecklist.length;

  const conditionsSatisfied = projection.lenderConditions.filter(
    (c) => c.status === 'satisfied' || c.waived,
  ).length;
  const conditionsTotal = projection.lenderConditions.length;

  const daysLeft = daysUntilClosing(projection.closingDate);
  const closingDateLabel = projection.closingDate
    ? new Date(projection.closingDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <div style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 style={styles.stageName}>Closing</h2>
          <p style={styles.stageSubtitle}>
            {closingDateLabel
              ? `Closing event: ${closingDateLabel}${daysLeft !== null ? ` · ${daysLeft > 0 ? `${daysLeft} days away` : daysLeft === 0 ? 'Today' : 'Past closing date'}` : ''}`
              : 'Closing stage — final steps before deed transfer'}
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <PersonaChip
            persona={viewer.role}
            label={resolvePersonaLabel(viewer.role)}
          />
        </div>
      </div>

      {/* ── Summary strip ── */}
      <div style={styles.summaryStrip}>
        {closingDateLabel && (
          <>
            <div style={styles.summaryItem}>
              <span style={styles.summaryKey}>Days to Close</span>
              <span
                style={{
                  ...styles.summaryVal,
                  color:
                    daysLeft !== null && daysLeft <= 7
                      ? 'var(--color-danger)'
                      : 'var(--color-text)',
                }}
              >
                {daysLeft !== null
                  ? daysLeft > 0
                    ? `${daysLeft}d`
                    : 'Today'
                  : '—'}
              </span>
            </div>
            <div style={styles.summaryDivider} />
          </>
        )}
        {checklistTotal > 0 && (
          <>
            <div style={styles.summaryItem}>
              <span style={styles.summaryKey}>Checklist Progress</span>
              <span style={styles.summaryVal}>
                {checklistDone}/{checklistTotal}
              </span>
            </div>
            <div style={styles.summaryDivider} />
          </>
        )}
        {conditionsTotal > 0 && (
          <>
            <div style={styles.summaryItem}>
              <span style={styles.summaryKey}>Lender Conditions</span>
              <span
                style={{
                  ...styles.summaryVal,
                  color:
                    conditionsSatisfied < conditionsTotal
                      ? 'var(--color-danger)'
                      : 'var(--color-success)',
                }}
              >
                {conditionsSatisfied}/{conditionsTotal} met
              </span>
            </div>
            <div style={styles.summaryDivider} />
          </>
        )}
        <div style={styles.summaryItem}>
          <span style={styles.summaryKey}>Title Status</span>
          <span
            style={{
              ...styles.summaryVal,
              color:
                projection.titleCommitment?.status === 'clear'
                  ? 'var(--color-success)'
                  : projection.titleCommitment?.status === 'exceptions-pending'
                    ? 'var(--color-danger)'
                    : 'var(--color-text)',
            }}
          >
            {projection.titleCommitment
              ? projection.titleCommitment.status === 'clear'
                ? 'Clear'
                : projection.titleCommitment.status === 'exceptions-pending'
                  ? 'Exceptions Pending'
                  : 'Issued'
              : '—'}
          </span>
        </div>
      </div>

      {/* ── Scrollable content area ── */}
      <div style={styles.content}>
        {/* ── Blocking banners ── */}
        {blockingBanners.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--spacing-sm)',
              marginBottom: 'var(--spacing-lg)',
            }}
          >
            {blockingBanners.map((msg, i) => (
              <BlockingBanner key={i} message={msg} />
            ))}
          </div>
        )}

        {/* ── Closing Checklist ── */}
        {checklistTotal > 0 && (
          <section style={{ marginBottom: 'var(--spacing-lg)' }}>
            <ClosingChecklist
              items={projection.closingChecklist}
              canUpdateChecklist={projection.canUpdateChecklist}
            />
          </section>
        )}

        {/* ── Lender Conditions + Title Status ── */}
        {/* Two-column when both are visible; single-column when only conditions visible;
            TitleStatus always renders — it handles the no-access state internally. */}
        {conditionsTotal > 0 && projection.titleCommitment !== undefined && (
          <div style={{ ...styles.twoCol, marginBottom: 'var(--spacing-lg)' }}>
            <LenderConditions
              conditions={projection.lenderConditions}
              canUpdateConditions={projection.canUpdateConditions}
            />
            <TitleStatus
              titleCommitment={projection.titleCommitment}
              showFullExceptions={projection.showFullExceptions}
              canUpdateTitle={projection.canUpdateTitle}
            />
          </div>
        )}
        {conditionsTotal > 0 && projection.titleCommitment === undefined && (
          <section style={{ marginBottom: 'var(--spacing-lg)' }}>
            <LenderConditions
              conditions={projection.lenderConditions}
              canUpdateConditions={projection.canUpdateConditions}
            />
          </section>
        )}
        {/* conditionsTotal === 0: Title/Broker personas — LenderConditions no-access card +
            TitleStatus side by side. LenderConditions renders its own "not visible" message
            for empty arrays; TitleStatus renders its own when titleCommitment is undefined. */}
        {conditionsTotal === 0 && (
          <div style={{ ...styles.twoCol, marginBottom: 'var(--spacing-lg)' }}>
            <LenderConditions
              conditions={projection.lenderConditions}
              canUpdateConditions={projection.canUpdateConditions}
            />
            <TitleStatus
              titleCommitment={projection.titleCommitment}
              showFullExceptions={projection.showFullExceptions}
              canUpdateTitle={projection.canUpdateTitle}
            />
          </div>
        )}

        {/* ── Recording Tracker ── */}
        <section style={{ marginBottom: 'var(--spacing-lg)' }}>
          <RecordingTracker
            recordingStatus={projection.recordingStatus}
            canUpdateRecording={projection.canUpdateRecording}
          />
        </section>
      </div>

      {/* ── Footer nav ── */}
      <div style={styles.footer}>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            const path = window.location.pathname.replace(
              '/closing',
              '/capital-raise',
            );
            window.history.pushState(null, '', path);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        >
          &#8592; Capital Raise
        </Button>
        <div style={styles.footerCenter} />
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  stageRoot: {
    display: 'flex',
    flexDirection: 'column' as const,
    height: '100%',
    overflow: 'hidden',
    background: 'var(--color-bg)',
  },
  stageHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    background: 'var(--color-surface)',
  },
  stageName: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  stageSubtitle: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-xs) 0 0',
    lineHeight: 1.4,
  },
  personaLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexShrink: 0,
  },
  personaLabelText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  summaryStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-lg)',
    padding: 'var(--spacing-sm) var(--spacing-lg)',
    background: 'var(--color-surface-2)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    overflowX: 'auto' as const,
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
    flexShrink: 0,
  },
  summaryKey: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  summaryVal: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  summaryDivider: {
    width: '1px',
    height: 'var(--space-7)',
    background: 'var(--color-border)',
    flexShrink: 0,
  },
  content: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-lg)',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 'var(--spacing-lg)',
    marginBottom: 'var(--spacing-lg)',
    alignItems: 'start',
  },
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'color-mix(in srgb, var(--color-danger) 15%, transparent)',
    border: '1px solid color-mix(in srgb, var(--color-danger) 28%, transparent)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-danger)',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-sm) var(--spacing-lg)',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    flexShrink: 0,
  },
  footerCenter: {
    flex: 1,
  },
  noAccessRoot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: 'var(--spacing-xl)',
    background: 'var(--color-bg)',
  },
} as const;
