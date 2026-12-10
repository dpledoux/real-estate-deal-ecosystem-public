/**
 * BlockingItems — right pane of the DD stage 3-pane layout.
 *
 * Renders the filtered task list for the current viewer, sorted so
 * incomplete items (todo, in-progress, blocked) come before complete ones.
 * The parent (DDStage) derives the all-complete boolean directly from its
 * filtered task list — no callback needed.
 */
import { Badge, Card, type BadgeTone } from '@rede/design-system';
import { type Task, type TaskStatus } from '@/schemas/Task';
import { type Party } from '@/schemas/Party';

// ── Status ordering and display config ────────────────────────────────────────

// Lower number = earlier in sorted list (shows incomplete first)
const STATUS_ORDER: Record<TaskStatus, number> = {
  'todo':        0,
  'in-progress': 1,
  'blocked':     2,
  'done':        3,
  'skipped':     4,
};

interface StatusConfig {
  label: string;
  color: string;
  iconChar: string;
}

/**
 * Maps a task status to DS Badge props. A `tone` carries a semantic soft tint;
 * statuses with no semantic tone fall back to the `secondary` variant.
 */
type StatusBadgeProps =
  | { tone: BadgeTone; variant?: undefined }
  | { variant: 'secondary'; tone?: undefined };

const STATUS_BADGE: Record<TaskStatus, StatusBadgeProps> = {
  'todo':        { variant: 'secondary' },
  'in-progress': { tone: 'warn' },
  'blocked':     { tone: 'danger' },
  'done':        { tone: 'success' },
  'skipped':     { variant: 'secondary' },
};

const STATUS_CONFIG: Record<TaskStatus, StatusConfig> = {
  'todo': {
    label: 'Not started',
    color: 'var(--color-text-dim)',
    iconChar: '○',
  },
  'in-progress': {
    label: 'In progress',
    color: 'var(--color-warn)',
    iconChar: '◑',
  },
  'blocked': {
    label: 'Blocked',
    color: 'var(--color-danger)',
    iconChar: '⊘',
  },
  'done': {
    label: 'Complete',
    color: 'var(--color-success)',
    iconChar: '●',
  },
  'skipped': {
    label: 'Skipped',
    color: 'var(--color-neutral)',
    iconChar: '—',
  },
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface BlockingItemsProps {
  tasks: Task[];
  parties: Party[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

function isComplete(status: TaskStatus): boolean {
  return status === 'done' || status === 'skipped';
}

function formatDueDate(isoString: string | undefined): string {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function resolvePartyName(partyId: string | undefined, parties: Party[]): string {
  if (!partyId) return '';
  const party = parties.find((p) => p.id === partyId);
  if (!party) return '';
  return party.personName ?? party.firmName;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function BlockingItems({ tasks, parties }: BlockingItemsProps) {
  const sorted = sortTasks(tasks);
  const allComplete = sorted.length > 0 && sorted.every((t) => isComplete(t.status));
  const incompleteCount = sorted.filter((t) => !isComplete(t.status)).length;

  return (
    <Card role="region" aria-label="Blocking Items" style={styles.panel}>
      {/* Pane header */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>Blocking Items</span>
        <Badge tone={incompleteCount > 0 ? 'danger' : 'success'} variant="outline">
          {incompleteCount > 0 ? `${incompleteCount} open` : 'All clear'}
        </Badge>
      </div>

      {tasks.length === 0 ? (
        <div style={styles.emptyState}>
          <p style={styles.emptyText}>No blocking items visible for your role in this stage.</p>
        </div>
      ) : (
        <div style={styles.scrollArea}>
          {sorted.map((task) => {
            const cfg = STATUS_CONFIG[task.status];
            const complete = isComplete(task.status);
            const ownerName = resolvePartyName(task.assigneePartyId, parties);
            const dueLabel = formatDueDate(task.dueDate);

            return (
              <div
                key={task.id}
                style={{
                  ...styles.taskRow,
                  ...(complete ? styles.taskRowComplete : {}),
                }}
              >
                {/* Status icon */}
                <span
                  style={{
                    ...styles.statusIcon,
                    color: cfg.color,
                  }}
                  aria-label={cfg.label}
                  title={cfg.label}
                >
                  {cfg.iconChar}
                </span>

                {/* Task body */}
                <div style={styles.taskBody}>
                  <span
                    style={{
                      ...styles.taskTitle,
                      ...(complete ? styles.taskTitleComplete : {}),
                    }}
                  >
                    {task.title}
                  </span>

                  <div style={styles.taskMeta}>
                    {ownerName && (
                      <span style={styles.taskOwner}>{ownerName}</span>
                    )}
                    {dueLabel && (
                      <span
                        style={{
                          ...styles.taskDue,
                          ...(isOverdue(task) ? styles.taskDueOverdue : {}),
                        }}
                      >
                        Due {dueLabel}
                      </span>
                    )}
                  </div>

                  {/* Status chip */}
                  <Badge {...STATUS_BADGE[task.status]} style={styles.statusChip}>
                    {cfg.label}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Summary footer */}
      {tasks.length > 0 && (
        <div style={styles.footer}>
          {allComplete ? (
            <span style={styles.footerAllClear}>All items complete — ready to proceed</span>
          ) : (
            <span style={styles.footerBlocking}>
              {incompleteCount} item{incompleteCount !== 1 ? 's' : ''} blocking stage progression
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

// ── Overdue check ─────────────────────────────────────────────────────────────

function isOverdue(task: Task): boolean {
  if (!task.dueDate || isComplete(task.status)) return false;
  return new Date(task.dueDate) < new Date();
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 0,
    padding: 0,
    borderRadius: 0,
    boxShadow: 'none',
    background: 'var(--color-surface)',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeft: '1px solid var(--color-border)',
    height: '100%',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md) var(--spacing-md) var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-label)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-sm) 0',
  },
  taskRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    borderBottom: '1px solid var(--color-border-soft)',
    transition: 'background var(--duration-fast)',
  },
  taskRowComplete: {
    opacity: 0.55,
  },
  statusIcon: {
    // Display-scale status glyph (●◑⊘); no app-tier font-size token above base (13px).
    /* FEEDBACK: design-system needs a display type scale (--font-size-lg/xl) */
    fontSize: '16px',
    flexShrink: 0,
    marginTop: '1px',
    lineHeight: 1,
    width: '16px',
    textAlign: 'center' as const,
    fontWeight: 'var(--font-weight-bold)',
  },
  taskBody: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--space-1)',
  },
  taskTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    lineHeight: 1.3,
  },
  taskTitleComplete: {
    textDecoration: 'line-through',
    color: 'var(--color-text-muted)',
  },
  taskMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  taskOwner: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  taskDue: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  taskDueOverdue: {
    color: 'var(--color-danger)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  statusChip: {
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    alignSelf: 'flex-start' as const,
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'var(--spacing-xl)',
  },
  emptyText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
    textAlign: 'center' as const,
    lineHeight: 1.5,
  },
  footer: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    borderTop: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  footerBlocking: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-warn)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  footerAllClear: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-success)',
    fontWeight: 'var(--font-weight-semibold)',
  },
} as const;
