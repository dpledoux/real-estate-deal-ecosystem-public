/**
 * LOITimeline — LOI date milestones display.
 *
 * Shows key LOI dates as a vertical timeline:
 *   - LOI Send Date
 *   - Seller Response Expected
 *   - Offer Expiration
 *
 * Per design notes: Send Date (2025-10-15), Seller Response Expected (2025-10-20),
 * Expiration (2025-10-31) — but the component reads from the LoiProjectedView.
 *
 * Receives LoiProjectedView — never branches on viewer.role.
 */
import { Card, CardContent, CardHeader } from '@rede/design-system';
import { type LoiProjectedView } from '@/lib/projectDealForLoi';

// ── Mock timeline dates (LOI-stage specific, from fixture context) ─────────────
// These dates represent the LOI negotiation timeline prior to signing.
// Derived from the fixture: LOI v1 submitted Oct 18 → signed Oct 22.

const LOI_TIMELINE_DATES = {
  sendDate: '2025-10-15T10:00:00Z',        // Initial LOI circulated to seller's broker
  sellerResponseExpected: '2025-10-20T17:00:00Z', // Seller's 5-day response window
  offerExpiration: '2025-10-31T23:59:00Z', // LOI offer expiration before PSA
} as const;

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function fmtDayOfWeek(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });
}

function isPast(iso: string): boolean {
  return new Date(iso) < new Date();
}

// ── Timeline event ────────────────────────────────────────────────────────────

interface TimelineEvent {
  label: string;
  date: string;
  note?: string;
}

function TimelineItem({
  event,
  isLast,
}: {
  event: TimelineEvent;
  isLast: boolean;
}) {
  const past = isPast(event.date);

  return (
    <div style={styles.timelineItem}>
      {/* Vertical line + dot */}
      <div style={styles.timelineLeft}>
        <div
          style={{
            ...styles.timelineDot,
            background: past ? 'var(--color-success)' : 'var(--color-accent)',
            borderColor: past ? 'var(--color-success)' : 'var(--color-accent)',
          }}
        >
          {past && <span style={styles.dotCheck}>&#10003;</span>}
        </div>
        {!isLast && (
          <div
            style={{
              ...styles.timelineLine,
              background: past ? 'var(--color-success)' : 'var(--color-border)',
            }}
          />
        )}
      </div>

      {/* Content */}
      <div style={styles.timelineContent}>
        <p style={styles.eventLabel}>{event.label}</p>
        <p style={styles.eventDate}>
          {fmtDate(event.date)}
          <span style={styles.eventDow}>&nbsp;· {fmtDayOfWeek(event.date)}</span>
        </p>
        {event.note && (
          <p style={styles.eventNote}>{event.note}</p>
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface LOITimelineProps {
  loi: LoiProjectedView;
}

export function LOITimeline({ loi }: LOITimelineProps) {
  // Build timeline from fixture dates + LOI projected view
  const events: TimelineEvent[] = [
    {
      label: 'LOI Circulated to Seller',
      date: LOI_TIMELINE_DATES.sendDate,
      note: 'LOI v1 sent via listing broker (Marcus & Millichap)',
    },
    {
      label: 'Seller Response Expected',
      date: LOI_TIMELINE_DATES.sellerResponseExpected,
      note: '5-business-day seller review window',
    },
    {
      label: 'Offer Expiration',
      date: LOI_TIMELINE_DATES.offerExpiration,
      note: loi.status === 'signed'
        ? 'LOI executed before expiration on Oct 22, 2025'
        : 'LOI expires if not signed by this date',
    },
  ];

  // Add signed date if present
  if (loi.status === 'signed' && loi.signedDate) {
    events.push({
      label: 'LOI Executed',
      date: loi.signedDate,
      note: 'Signed by both parties via DocuSign. Proceeds to PSA negotiation.',
    });
  }

  // Add closing date target if present
  if (loi.closingDateTarget) {
    events.push({
      label: 'Target Closing Date',
      date: loi.closingDateTarget,
      note: 'Per LOI terms — subject to PSA and all contingency satisfaction.',
    });
  }

  // Sort by date
  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <Card style={styles.root}>
      <CardHeader style={styles.cardHeader}>
        <h4 data-slot="card-title" style={styles.sectionTitle}>
          LOI Timeline
        </h4>
      </CardHeader>
      <CardContent style={styles.cardContent}>
        <div style={styles.timeline}>
          {sortedEvents.map((event, i) => (
            <TimelineItem
              key={event.label}
              event={event}
              isLast={i === sortedEvents.length - 1}
            />
          ))}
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
  timeline: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 0,
  },
  timelineItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--spacing-md)',
    paddingBottom: 'var(--spacing-md)',
  },
  timelineLeft: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    flexShrink: 0,
    width: '20px',
  },
  // Shape geometry — timeline rail; follows REA-60/RecordingTracker precedent.
  // No DS Timeline primitive exists yet (see forward sensor in conformance test).
  timelineDot: {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    border: '2px solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dotCheck: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-bg)',
    fontWeight: 'var(--font-weight-bold)',
    lineHeight: 1,
  },
  // Shape geometry — timeline rail; follows REA-60/RecordingTracker precedent.
  // No DS Timeline primitive exists yet (see forward sensor in conformance test).
  timelineLine: {
    width: '2px',
    flex: 1,
    minHeight: '16px',
    marginTop: '2px',
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 'var(--spacing-xs)',
  },
  eventLabel: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-2xs)',
    lineHeight: 1.3,
  },
  eventDate: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    margin: '0 0 var(--spacing-xs)',
    fontVariantNumeric: 'tabular-nums',
  },
  eventDow: {
    color: 'var(--color-text-dim)',
    fontSize: 'var(--font-size-2xs)',
  },
  eventNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    lineHeight: 1.4,
    margin: 0,
  },
} as const;
