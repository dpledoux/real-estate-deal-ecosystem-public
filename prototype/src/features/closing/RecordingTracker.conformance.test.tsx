// @vitest-environment jsdom
/**
 * RecordingTracker DS-conformance tests (REA-66).
 *
 * Asserts that every design-sensitive inline style on RecordingTracker uses a
 * CSS custom property reference (var(--token)) rather than a hardcoded literal,
 * that the chrome is built on DS primitives (Card / Button / EmptyState), that
 * the heading role survives the DS swap, and that the no-access path renders a
 * DS EmptyState.
 *
 * jsdom does NOT resolve CSS custom properties, so these assertions read the
 * inline `style` contract (e.g. `el.style.color === 'var(--color-success)'`),
 * not the computed cascade.
 *
 * Section E seeds the forward sensor: the milestone timeline is hand-rolled
 * SHAPE geometry (borderRadius: 50% nodes + connectors) because the DS has no
 * Timeline primitive yet — that single it.fails flips green the day a DS
 * Timeline lands.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RecordingTracker } from './RecordingTracker';
import { type RecordingStatus } from '@/schemas/Closing';

// ── Local fixture (intentionally not imported from ClosingStage.conformance) ───

function makeRecording(): RecordingStatus {
  return {
    targetRecordingDate: '2025-03-15T00:00:00Z',
    actualRecordingDate: '2025-03-14T00:00:00Z',
    countyRecordingNumber: 'CR-2025-001234',
    milestones: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        key: 'deed_recorded',
        label: 'Deed Recorded',
        ownerRole: 'title',
        status: 'completed',
        completedAt: '2025-03-14T10:00:00Z',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        key: 'title_updated',
        label: 'Title Updated',
        ownerRole: 'title',
        status: 'pending',
        completedAt: undefined,
      },
    ],
  };
}

describe('RecordingTracker — DS conformance', () => {
  // ── A. DS primitives ────────────────────────────────────────────────────────
  describe('A. DS primitives', () => {
    it('root is a DS Card ([data-slot="card"])', () => {
      const { container } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
    });

    it('heading role survives the DS swap as a level-3 <h3>', () => {
      const { getByRole } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      const heading = getByRole('heading', { name: /Recording Tracker/i });
      expect(heading.tagName).toBe('H3');
      expect(heading.getAttribute('data-slot')).toBe('card-title');
    });
  });

  // ── B. Token assertions ─────────────────────────────────────────────────────
  describe('B. Token assertions', () => {
    it('H3 title uses font-size / font-weight / color tokens (no literals)', () => {
      const { getByRole } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      const title = getByRole('heading', { name: /Recording Tracker/i });
      expect(title.style.fontSize).toBe('var(--font-size-md)');
      expect(title.style.fontWeight).toBe('var(--font-weight-bold)');
      expect(title.style.color).toBe('var(--color-text)');
      // Negative guards — no hardcoded primitives leaked through.
      expect(title.style.fontSize).not.toMatch(/^\d+px$/);
      expect(title.style.fontWeight).not.toMatch(/^\d+$/);
      expect(title.style.color).not.toMatch(/^#/);
    });

    it('completed-count text uses font-size / font-weight / color tokens', () => {
      const { getByText } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      // "1 / 2 milestones"
      const count = getByText(/milestones$/i);
      expect(count.style.fontSize).toBe('var(--font-size-sm)');
      expect(count.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(count.style.color).toBe('var(--color-text-muted)');
      expect(count.style.fontSize).not.toMatch(/^\d+px$/);
      expect(count.style.color).not.toMatch(/^#/);
    });

    it('meta-strip key uses font-size / letter-spacing / color tokens', () => {
      const { getByText } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      const key = getByText('Target Recording');
      expect(key.style.fontSize).toBe('var(--font-size-xs)');
      expect(key.style.letterSpacing).toBe('var(--letter-spacing-caps)');
      expect(key.style.color).toBe('var(--color-text-dim)');
      expect(key.style.fontSize).not.toMatch(/^\d+px$/);
      expect(key.style.letterSpacing).not.toMatch(/^[\d.]+em$/);
      expect(key.style.color).not.toMatch(/^#/);
    });

    it('actual-recording date value uses the success color token', () => {
      const { getByText } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      // 'Actual Recording' key followed by the formatted date value sibling.
      const label = getByText('Actual Recording');
      const value = label.nextElementSibling as HTMLElement;
      expect(value).not.toBeNull();
      expect(value.style.color).toBe('var(--color-success)');
      expect(value.style.color).not.toMatch(/^#/);
    });

    it('county recording number uses font-family (mono) + color tokens', () => {
      const { getByText } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      const value = getByText('CR-2025-001234');
      expect(value.style.fontFamily).toBe('var(--font-mono)');
      expect(value.style.color).toBe('var(--color-success)');
      expect(value.style.fontWeight).toBe('var(--font-weight-semibold)');
      expect(value.style.color).not.toMatch(/^#/);
    });

    it('completed milestone node uses background + color tokens (round shape intentional)', () => {
      const { getByText } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      // The completed node renders a '✓' glyph; its parent is the round node div.
      const node = getByText('✓');
      expect(node.style.background).toBe('var(--color-success)');
      expect(node.style.color).toBe('var(--color-bg)');
      // borderRadius: '50%' is an intentional non-token SHAPE value — the DS has
      // no Timeline primitive yet (see Section E forward sensor).
      expect(node.style.borderRadius).toBe('50%');
      expect(node.style.background).not.toMatch(/^#/);
      expect(node.style.color).not.toMatch(/^#/);
    });

    it('pending milestone node uses the surface-2 background token (no hex)', () => {
      const { container } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      // Nodes are the only borderRadius:50% elements; the 2nd is the pending one.
      const nodes = Array.from(
        container.querySelectorAll('div'),
      ).filter((d) => (d as HTMLElement).style.borderRadius === '50%') as HTMLElement[];
      expect(nodes.length).toBeGreaterThanOrEqual(2);
      const pendingNode = nodes[1];
      if (!pendingNode) throw new Error('expected pending milestone node');
      expect(pendingNode.style.background).toBe('var(--color-surface-2)');
      expect(pendingNode.style.background).not.toMatch(/^#/);
    });
  });

  // ── C. No-access path ───────────────────────────────────────────────────────
  describe('C. No-access path', () => {
    it('renders a DS EmptyState (not a raw card) when recordingStatus is undefined', () => {
      const { container, getByText } = render(
        <RecordingTracker
          recordingStatus={undefined}
          canUpdateRecording={false}
        />,
      );
      expect(container.querySelector('[data-slot="empty-state"]')).not.toBeNull();
      expect(
        getByText(/Recording information is not visible for your role\./i),
      ).toBeTruthy();
    });
  });

  // ── D. Interaction / buttons ────────────────────────────────────────────────
  describe('D. Interaction / buttons', () => {
    it('renders DS Buttons with aria-pressed reflecting the active status', () => {
      const { container } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={true}
        />,
      );
      const buttons = Array.from(
        container.querySelectorAll('[data-slot="button"]'),
      ) as HTMLElement[];
      // 2 milestones x (Pending + Completed) = 4 toggle buttons.
      expect(buttons.length).toBeGreaterThanOrEqual(4);

      // Completed milestone → its 'Completed' button is the pressed one.
      const pressedCompleted = buttons.find(
        (b) =>
          b.textContent === 'Completed' &&
          b.getAttribute('aria-pressed') === 'true',
      );
      expect(pressedCompleted).not.toBeUndefined();

      // Pending milestone → its 'Pending' button is the pressed one.
      const pressedPending = buttons.find(
        (b) =>
          b.textContent === 'Pending' &&
          b.getAttribute('aria-pressed') === 'true',
      );
      expect(pressedPending).not.toBeUndefined();
    });

    it('hides the toggle buttons when canUpdateRecording is false', () => {
      const { container } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      expect(container.querySelector('[data-slot="button"]')).toBeNull();
    });
  });

  // ── E. Forward sensors (expected failures) ──────────────────────────────────
  describe('E. Forward sensors (expected failures)', () => {
    // EXACTLY ONE it.fails — flips green when a DS Timeline primitive lands and
    // RecordingTracker's hand-rolled milestone rail is replaced by it.
    // pending DS Timeline primitive
    it.fails('milestone status nodes are wrapped in a DS [data-slot="timeline"]', () => {
      const { container } = render(
        <RecordingTracker
          recordingStatus={makeRecording()}
          canUpdateRecording={false}
        />,
      );
      expect(container.querySelector('[data-slot="timeline"]')).not.toBeNull();
    });
  });
});
