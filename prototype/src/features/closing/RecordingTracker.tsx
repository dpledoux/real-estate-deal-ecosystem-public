/**
 * RecordingTracker — deed recording timeline.
 *
 * Title: full control, can update milestones.
 * Attorney/Sponsor: read-only status.
 * Others: undefined recordingStatus passed — component renders no-access card.
 *
 * ── DS conformance (REA-60) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Button /
 * EmptyState). The only inline geometry that remains is the timeline rail —
 * dot/connector SHAPE primitives (`borderRadius: '50%'`, the 16px node, the 2px
 * connector, the 20px rail column). Those are not design-token positions; the DS
 * has no Timeline primitive yet (see the seeded forward sensor in the conformance
 * suite). Every other colour / size / weight is a `var(--*)` token.
 */
import { useState, useEffect } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
} from '@rede/design-system';
import {
  type RecordingStatus,
  type RecordingMilestone,
  type RecordingMilestoneStatus,
} from '@/schemas/Closing';

// ── Milestone row ─────────────────────────────────────────────────────────────

interface MilestoneRowProps {
  milestone: RecordingMilestone;
  isLast: boolean;
  canUpdate: boolean;
  onStatusChange: (id: string, status: RecordingMilestoneStatus) => void;
}

function MilestoneRow({
  milestone,
  isLast,
  canUpdate,
  onStatusChange,
}: MilestoneRowProps) {
  const isCompleted = milestone.status === 'completed';
  const ownerLabel =
    milestone.ownerRole.charAt(0).toUpperCase() + milestone.ownerRole.slice(1);

  const completedAt = milestone.completedAt
    ? new Date(milestone.completedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <div
      style={{
        display: 'flex',
        gap: 'var(--spacing-md)',
        padding: 'var(--spacing-sm) var(--spacing-md)',
      }}
    >
      {/* Timeline column — SHAPE geometry, not design-token positions */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          flexShrink: 0,
          width: '20px',
        }}
      >
        {/* Node */}
        <div
          style={{
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: isCompleted ? 'var(--color-success)' : 'var(--color-surface-2)',
            border: `2px solid ${isCompleted ? 'var(--color-success)' : 'var(--color-border)'}`,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 'var(--font-size-xs)',
            color: isCompleted ? 'var(--color-bg)' : 'var(--color-text-dim)',
            marginTop: '2px',
          }}
        >
          {isCompleted ? '✓' : ''}
        </div>
        {/* Connector line */}
        {!isLast && (
          <div
            style={{
              width: '2px',
              flex: 1,
              minHeight: '20px',
              background: isCompleted ? 'var(--color-success)' : 'var(--color-border)',
              marginTop: '2px',
            }}
          />
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, paddingBottom: isLast ? 0 : 'var(--spacing-sm)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--spacing-sm)',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span
              style={{
                fontSize: 'var(--font-size-base)',
                fontWeight: isCompleted
                  ? 'var(--font-weight-medium)'
                  : 'var(--font-weight-normal)',
                color: isCompleted
                  ? 'var(--color-text-muted)'
                  : 'var(--color-text)',
                textDecoration: isCompleted ? 'line-through' : 'none',
              }}
            >
              {milestone.label}
            </span>
            <span
              style={{
                display: 'block',
                fontSize: 'var(--font-size-2xs)',
                color: 'var(--color-text-dim)',
                marginTop: 'var(--spacing-2xs)',
              }}
            >
              Owner: {ownerLabel}
              {completedAt ? ` · Completed ${completedAt}` : ''}
            </span>
          </div>

          {canUpdate && (
            <div style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
              <Button
                type="button"
                variant={milestone.status === 'pending' ? 'secondary' : 'outline'}
                size="xs"
                aria-pressed={milestone.status === 'pending'}
                onClick={() => onStatusChange(milestone.id, 'pending')}
              >
                Pending
              </Button>
              <Button
                type="button"
                variant={milestone.status === 'completed' ? 'secondary' : 'outline'}
                size="xs"
                aria-pressed={milestone.status === 'completed'}
                onClick={() => onStatusChange(milestone.id, 'completed')}
              >
                Completed
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface RecordingTrackerProps {
  recordingStatus: RecordingStatus | undefined;
  canUpdateRecording: boolean;
}

export function RecordingTracker({
  recordingStatus,
  canUpdateRecording,
}: RecordingTrackerProps) {
  const [localStatus, setLocalStatus] = useState<RecordingStatus | undefined>(
    recordingStatus,
  );

  // Sync local state when persona changes (parent re-renders with new recording data)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: reset editable copy when the persona-filtered prop changes (prototype; refactor to derive-on-render later)
    setLocalStatus(recordingStatus);
  }, [recordingStatus]);

  const handleMilestoneStatusChange = (
    id: string,
    status: RecordingMilestoneStatus,
  ) => {
    if (!localStatus) return;
    const now = new Date().toISOString();
    setLocalStatus({
      ...localStatus,
      milestones: localStatus.milestones.map((m) =>
        m.id === id
          ? {
              ...m,
              status,
              completedAt: status === 'completed' ? now : undefined,
            }
          : m,
      ),
    });
  };

  if (!localStatus) {
    return <EmptyState title="Recording information is not visible for your role." />;
  }

  const completedCount = localStatus.milestones.filter(
    (m) => m.status === 'completed',
  ).length;
  const totalCount = localStatus.milestones.length;

  const targetDate = localStatus.targetRecordingDate
    ? new Date(localStatus.targetRecordingDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const actualDate = localStatus.actualRecordingDate
    ? new Date(localStatus.actualRecordingDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Header */}
      <CardHeader style={styles.header}>
        <h3 data-slot="card-title" style={styles.title}>
          Recording Tracker
        </h3>
        <span style={styles.countText}>
          {completedCount} / {totalCount} milestones
        </span>
      </CardHeader>

      <CardContent style={styles.body}>
        {/* Meta strip */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--spacing-lg)',
            padding: 'var(--spacing-sm) var(--spacing-md)',
            background: 'var(--color-surface-2)',
            borderBottom: '1px solid var(--color-border)',
            flexWrap: 'wrap',
          }}
        >
          {targetDate && (
            <div>
              <div style={styles.metaKey}>Target Recording</div>
              <div style={styles.metaVal}>{targetDate}</div>
            </div>
          )}
          {actualDate && (
            <div>
              <div style={styles.metaKey}>Actual Recording</div>
              <div style={{ ...styles.metaVal, color: 'var(--color-success)' }}>
                {actualDate}
              </div>
            </div>
          )}
          {localStatus.countyRecordingNumber && (
            <div>
              <div style={styles.metaKey}>Recording Number</div>
              <div
                style={{
                  ...styles.metaVal,
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-success)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {localStatus.countyRecordingNumber}
              </div>
            </div>
          )}
        </div>

        {/* Milestone timeline */}
        <div style={{ padding: 'var(--spacing-sm) 0' }}>
          {localStatus.milestones.map((milestone, idx) => (
            <MilestoneRow
              key={milestone.id}
              milestone={milestone}
              isLast={idx === localStatus.milestones.length - 1}
              canUpdate={canUpdateRecording}
              onStatusChange={handleMilestoneStatusChange}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  header: {
    display: 'flex',
    flexDirection: 'row' as const,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md)',
    borderBottom: '1px solid var(--color-border)',
  },
  title: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
  },
  countText: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
  },
  body: {
    padding: 0,
  },
  metaKey: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  metaVal: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-medium)',
    color: 'var(--color-text)',
  },
} as const;
