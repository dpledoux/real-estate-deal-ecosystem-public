// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

import {
  DEAL_BRIDGEWATER,
  DEAL_LONG_NAME,
  DEAL_MISSING,
  DEALS,
  DEAL_STATUSES,
  PARTIES,
  PERSONA_IDS,
  type DealStatus,
  type PersonaId,
} from '@/patterns/mock-data';
import { MoneyFigure } from '@/patterns/MoneyFigure';
import { StatusPill } from '@/patterns/StatusPill';
import { PersonaChip } from '@/patterns/PersonaChip';
import { PartyAvatar } from '@/patterns/PartyAvatar';
import { MetricTile } from '@/patterns/MetricTile';
import { DealSummaryCard } from '@/patterns/DealSummaryCard';
import { DocumentRow } from '@/patterns/DocumentRow';
import { DealStageTimeline } from '@/patterns/DealStageTimeline';
import { DealsDataTable } from '@/patterns/DealsDataTable';
import { EmptyState } from '@/patterns/EmptyState';
import { PageHeader } from '@/patterns/PageHeader';
import {
  formatMoney,
  formatPercent,
  formatRatio,
  initialsOf,
  EM_DASH,
} from '@/patterns/format';
import { personaDark, personaLight } from '@/tokens';

// Radix (Tooltip/Avatar) needs these jsdom polyfills to mount.
beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/* ============================================ patterns render without throwing */

describe('patterns render on the normal fixture', () => {
  it('MoneyFigure renders', () => {
    render(<MoneyFigure value={31_450_000} />);
    expect(screen.getByText('$31,450,000')).toBeTruthy();
  });

  it('StatusPill renders', () => {
    const { container } = render(<StatusPill status="on-track" />);
    expect(container.querySelector('[data-slot="status-pill"]')).toBeTruthy();
  });

  it('PersonaChip renders', () => {
    const { container } = render(<PersonaChip persona="sponsor" />);
    expect(container.querySelector('[data-slot="persona-chip"]')).toBeTruthy();
  });

  it('PartyAvatar renders', () => {
    const { container } = render(<PartyAvatar party={PARTIES.investor} />);
    expect(container.querySelector('[data-slot="party-avatar"]')).toBeTruthy();
  });

  it('MetricTile renders', () => {
    const { container } = render(<MetricTile label="Cap Rate" value={6.95} kind="percent" />);
    expect(container.querySelector('[data-slot="metric-tile"]')).toBeTruthy();
  });

  it('DealSummaryCard renders', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_BRIDGEWATER} />);
    expect(container.querySelector('[data-slot="deal-summary-card"]')).toBeTruthy();
  });

  it('DocumentRow renders', () => {
    const { container } = render(
      <DocumentRow
        doc={{
          id: 'x',
          name: 'Pro Forma',
          kind: 'financial',
          version: 'v1.0',
          uploadedBy: 'Marcus Thorne',
          uploadedAt: 'Apr 01, 2026',
        }}
      />,
    );
    expect(container.querySelector('[data-slot="document-row"]')).toBeTruthy();
  });

  it('DealStageTimeline renders six stages', () => {
    const { container } = render(<DealStageTimeline current="dd" />);
    expect(container.querySelectorAll('[data-stage]').length).toBe(6);
  });

  it('PageHeader renders title + breadcrumbs', () => {
    render(
      <PageHeader title="Bridgewater Flats" breadcrumbs={[{ label: 'Deals', href: '#' }, { label: 'Bridgewater Flats' }]} />,
    );
    expect(screen.getByRole('heading', { level: 1, name: /bridgewater flats/i })).toBeTruthy();
  });

  it('EmptyState renders title + description', () => {
    render(<EmptyState title="No deals" description="Nothing here yet" />);
    expect(screen.getByText('No deals')).toBeTruthy();
    expect(screen.getByText('Nothing here yet')).toBeTruthy();
  });
});

/* ===================================================== MoneyFigure edge cases */

describe('MoneyFigure / formatters edge cases', () => {
  it('negative money keeps the sign and gets the negative data flag', () => {
    const { container } = render(<MoneyFigure value={-184_300} />);
    const el = container.querySelector('[data-slot="money-figure"]')!;
    expect(el.getAttribute('data-negative')).toBe('true');
    expect(el.textContent).toContain('-');
  });

  it('zero renders as $0, not em-dash', () => {
    render(<MoneyFigure value={0} />);
    expect(screen.getByText('$0')).toBeTruthy();
  });

  it('null renders em-dash with the missing flag, never NaN', () => {
    const { container } = render(<MoneyFigure value={null} />);
    const el = container.querySelector('[data-slot="money-figure"]')!;
    expect(el.textContent).toBe(EM_DASH);
    expect(el.getAttribute('data-missing')).toBe('true');
    expect(el.textContent).not.toContain('NaN');
  });

  it('undefined renders em-dash', () => {
    const { container } = render(<MoneyFigure value={undefined} />);
    expect(container.querySelector('[data-slot="money-figure"]')!.textContent).toBe(EM_DASH);
  });

  it('large compact value uses M suffix', () => {
    render(<MoneyFigure value={31_500_000} compact />);
    expect(screen.getByText('$31.5M')).toBeTruthy();
  });

  it('percent and ratio formatting', () => {
    expect(formatPercent(6.95)).toBe('6.95%');
    expect(formatRatio(1.42)).toBe('1.42x');
    expect(formatPercent(null)).toBe(EM_DASH);
    expect(formatRatio(undefined)).toBe(EM_DASH);
  });

  it('formatMoney compact handles K/M/B and negatives', () => {
    expect(formatMoney(982_600, { compact: true })).toBe('$982.6K');
    expect(formatMoney(2_184_500, { compact: true })).toBe('$2.2M');
    expect(formatMoney(-184_300, { compact: true })).toBe('-$184.3K');
    expect(formatMoney(0)).toBe('$0');
    expect(formatMoney(null)).toBe(EM_DASH);
  });
});

/* ============================================================= StatusPill set */

describe('StatusPill — each status maps to a stable data-status', () => {
  it.each(DEAL_STATUSES)('status "%s" sets data-status', (status: DealStatus) => {
    const { container } = render(<StatusPill status={status} />);
    const pill = container.querySelector('[data-slot="status-pill"]')!;
    expect(pill.getAttribute('data-status')).toBe(status);
  });
});

/* ================================================ PersonaChip / PartyAvatar set */

describe('PersonaChip / PartyAvatar — all six personas', () => {
  it.each(PERSONA_IDS)('PersonaChip "%s" sets data-persona + tone', (persona: PersonaId) => {
    const { container } = render(<PersonaChip persona={persona} />);
    const chip = container.querySelector('[data-slot="persona-chip"]')!;
    expect(chip.getAttribute('data-persona')).toBe(persona);
    expect(chip.getAttribute('data-tone')).toBe(persona);
  });

  it.each(PERSONA_IDS)('PartyAvatar "%s" sets persona + ring class', (persona: PersonaId) => {
    const { container } = render(<PartyAvatar party={PARTIES[persona]} />);
    const av = container.querySelector('[data-slot="party-avatar"]')!;
    expect(av.getAttribute('data-persona')).toBe(persona);
    expect(av.className).toContain(`ring-[var(--ds-${persona})]`);
  });

  // AC1 — fallback fill is an opaque ds-surface mix, never transparent.
  it.each(PERSONA_IDS)('PartyAvatar "%s" fallback fill mixes over ds-surface (opaque)', (persona: PersonaId) => {
    const { container } = render(<PartyAvatar party={PARTIES[persona]} />);
    const fallback = container.querySelector('[data-slot="avatar-fallback"]')!;
    expect(fallback.className).toContain(
      `color-mix(in_srgb,var(--ds-${persona})_18%,var(--ds-surface))`,
    );
    expect(fallback.className).not.toContain(',transparent)');
  });

  // AC3 — persona ring is present AND the slot override is intact (so AvatarGroup's
  // ring-background never wins over the persona ring).
  it.each(PERSONA_IDS)('PartyAvatar "%s" keeps persona ring + party-avatar slot', (persona: PersonaId) => {
    const { container } = render(<PartyAvatar party={PARTIES[persona]} />);
    const av = container.querySelector('[data-slot="party-avatar"]')!;
    expect(av.className).toContain('ring-2');
    expect(av.className).toContain(`ring-[var(--ds-${persona})]`);
    expect(av.getAttribute('data-slot')).toBe('party-avatar');
  });

  // AC2 — overlap proxy: in a DealSummaryCard roster, overlapping avatars are opaque.
  it('DealSummaryCard roster renders overlapping avatars with opaque fills', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_BRIDGEWATER} />);
    const group = container.querySelector('[data-slot="avatar-group"]')!;
    expect(group).toBeTruthy();
    expect(group.className).toContain('-space-x-2');

    const avatars = container.querySelectorAll('[data-slot="party-avatar"]');
    expect(avatars.length).toBeGreaterThanOrEqual(2);

    const fallbacks = Array.from(container.querySelectorAll('[data-slot="avatar-fallback"]'));
    expect(fallbacks.length).toBeGreaterThanOrEqual(2);
    for (const fb of fallbacks) {
      expect(fb.className).toContain('var(--ds-surface)');
      expect(fb.className).not.toContain(',transparent)');
    }
  });

  it('initialsOf derives two-letter initials and tolerates empties', () => {
    expect(initialsOf('Marcus Thorne')).toBe('MT');
    expect(initialsOf('Cher')).toBe('CH');
    expect(initialsOf('   ')).toBe('?');
  });
});

/* ===================================================== lp persona token wiring */

describe('lp persona token', () => {
  it('lp shares the investor value in both themes (today)', () => {
    expect(personaDark['--ds-lp']).toBe(personaDark['--ds-investor']);
    expect(personaLight['--ds-lp']).toBe(personaLight['--ds-investor']);
  });

  // forward-sensor: lp gets its own color when this story runs
  it.fails('lp diverges from investor (fails until lp gets its own color)', () => {
    expect(personaDark['--ds-lp']).not.toBe(personaDark['--ds-investor']);
  });
});

/* ============================================================ DealsDataTable */

describe('DealsDataTable', () => {
  it('empty input renders the EmptyState, not a table', () => {
    const { container } = render(<DealsDataTable deals={[]} />);
    expect(container.querySelector('[data-slot="empty-state"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="deals-data-table"]')).toBeNull();
  });

  it('renders one row per deal', () => {
    const { container } = render(<DealsDataTable deals={DEALS} />);
    const rows = container.querySelectorAll('[data-deal-row]');
    expect(rows.length).toBe(DEALS.length);
  });
});

/* ==================================================== long name + missing data */

describe('edge-case fixtures', () => {
  it('long-name deal truncates the title (truncate class present)', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_LONG_NAME} />);
    const heading = within(container as HTMLElement).getByRole('heading', { level: 3 });
    expect(heading.className).toContain('truncate');
  });

  it('missing-financials deal shows em-dash, never $NaN', () => {
    const { container } = render(<DealSummaryCard deal={DEAL_MISSING} />);
    const figures = Array.from(
      container.querySelectorAll('[data-slot="money-figure"]'),
    ).map((n) => n.textContent ?? '');
    expect(figures.some((t) => t === EM_DASH)).toBe(true);
    expect(figures.every((t) => !t.includes('NaN'))).toBe(true);
  });
});
