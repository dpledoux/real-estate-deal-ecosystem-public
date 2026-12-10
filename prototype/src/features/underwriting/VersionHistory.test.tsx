// @vitest-environment jsdom
/**
 * VersionHistory behavior regression tests.
 *
 * Covers the modal's interaction contract: backdrop-vs-panel click handling,
 * version selection, active-state aria, conditional notes/delta rendering,
 * dialog a11y attributes, and chronological ordering.
 */
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VersionHistory } from './VersionHistory';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type Party } from '@/schemas/Party';

const baseInputs = {
  acquisitionPrice: 4_250_000,
  units: 24,
  asIsNoi: 250_000,
  stabilizedNoi: 340_000,
  exitCapRate: 0.06,
  ltvPct: 0.65,
  interestRatePct: 0.065,
  amortYears: 30,
  termYears: 10,
  preferredReturnPct: 0.08,
  promotePct: 0.2,
  holdYears: 5,
  vacancyPct: 0.05,
  capexBudget: 0,
};

const SPONSOR_ID = '11111111-1111-4111-8111-111111111111';
const LENDER_ID = '22222222-2222-4222-8222-222222222222';

const parties: Party[] = [
  {
    id: SPONSOR_ID,
    role: 'sponsor',
    personName: 'Dana Sponsor',
    firmName: 'Apex Capital',
    email: 'dana@apex.example',
    isCoSponsor: false,
  },
  {
    id: LENDER_ID,
    role: 'lender',
    personName: 'Lee Lender',
    firmName: 'First Bank',
    email: 'lee@firstbank.example',
    isCoSponsor: false,
  },
];

const v1: SDAVersion = {
  versionNumber: 1,
  scenario: 'base',
  createdAt: '2027-01-10T12:00:00.000Z',
  createdByPartyId: LENDER_ID,
  inputs: baseInputs,
  isLenderUnderwriting: true,
  outputs: {
    entryCapRate: 0.058,
    exitPrice: 5_000_000,
    leveragedIrr: 0.05,
    equityMultiple: 1.2,
    averageCashOnCash: 0.06,
    stabilizedDscr: 1.1,
  },
};

const v2: SDAVersion = {
  versionNumber: 2,
  scenario: 'bull',
  createdAt: '2027-02-15T12:00:00.000Z',
  createdByPartyId: SPONSOR_ID,
  notes: 'Re-ran with tighter exit cap.',
  inputs: baseInputs,
  isLenderUnderwriting: false,
  outputs: {
    entryCapRate: 0.058,
    exitPrice: 5_400_000,
    leveragedIrr: 0.062,
    equityMultiple: 1.85,
    averageCashOnCash: 0.07,
    stabilizedDscr: 1.3,
  },
};

const v3: SDAVersion = {
  versionNumber: 3,
  scenario: 'base',
  createdAt: '2027-03-20T12:00:00.000Z',
  createdByPartyId: SPONSOR_ID,
  inputs: baseInputs,
  isLenderUnderwriting: false,
  outputs: {
    entryCapRate: 0.058,
    exitPrice: 5_500_000,
    leveragedIrr: 0.07,
    equityMultiple: 2.0,
    averageCashOnCash: 0.075,
    stabilizedDscr: 1.4,
  },
};

const versions = [v1, v2, v3];

interface Overrides {
  versions?: SDAVersion[];
  activeVersionNumber?: number;
  onSelectVersion?: (v: SDAVersion) => void;
  onClose?: () => void;
}

function renderHistory(overrides: Overrides = {}) {
  const onSelectVersion = overrides.onSelectVersion ?? vi.fn();
  const onClose = overrides.onClose ?? vi.fn();
  const result = render(
    <VersionHistory
      versions={overrides.versions ?? versions}
      parties={parties}
      activeVersionNumber={overrides.activeVersionNumber ?? v3.versionNumber}
      onSelectVersion={onSelectVersion}
      onClose={onClose}
    />,
  );
  return { ...result, onSelectVersion, onClose };
}

function backdropOf(container: HTMLElement): HTMLElement {
  return container.firstChild as HTMLElement;
}

function versionButtons(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll('button[aria-label^="View SDA version"]'),
  ) as HTMLElement[];
}

describe('VersionHistory — behavior', () => {
  it('backdrop click calls onClose', () => {
    const { container, onClose } = renderHistory();
    fireEvent.click(backdropOf(container));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('click inside the modal panel does not call onClose', () => {
    const { container, onClose } = renderHistory();
    const modal = backdropOf(container).firstChild as HTMLElement;
    fireEvent.click(modal);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('version card click calls onSelectVersion with the matching version', () => {
    const { container, onSelectVersion } = renderHistory();
    const v2Button = versionButtons(container).find(
      (b) => b.getAttribute('aria-label') === 'View SDA version 2',
    ) as HTMLElement;
    fireEvent.click(v2Button);
    expect(onSelectVersion).toHaveBeenCalledTimes(1);
    expect(onSelectVersion).toHaveBeenCalledWith(v2);
  });

  it('active version has aria-pressed=true, others false', () => {
    const { container } = renderHistory({ activeVersionNumber: 2 });
    const buttons = versionButtons(container);
    const pressed = buttons.filter(
      (b) => b.getAttribute('aria-pressed') === 'true',
    );
    const notPressed = buttons.filter(
      (b) => b.getAttribute('aria-pressed') === 'false',
    );
    expect(pressed).toHaveLength(1);
    expect(pressed[0]!.getAttribute('aria-label')).toBe('View SDA version 2');
    expect(notPressed).toHaveLength(2);
  });

  it('renders the notes paragraph only when version.notes is defined', () => {
    const { container } = renderHistory();
    const text = container.textContent ?? '';
    // v2 has notes authored by the sponsor.
    expect(text).toContain('Re-ran with tighter exit cap.');
    expect(text).toContain('Dana Sponsor:');
  });

  it('omits notes when no version has notes', () => {
    const noNotes = versions.map((v) => ({ ...v, notes: undefined }));
    const { container } = renderHistory({ versions: noNotes });
    const text = container.textContent ?? '';
    expect(text).not.toContain('Re-ran with tighter exit cap.');
  });

  it('renders a delta paragraph when consecutive versions differ above threshold', () => {
    const { container } = renderHistory();
    // v1 → v2 IRR/EM differ, so at least one italic delta paragraph renders.
    const delta = Array.from(container.querySelectorAll('p')).find((p) =>
      (p.textContent ?? '').startsWith('IRR '),
    );
    expect(delta).toBeDefined();
  });

  it('omits the delta paragraph when consecutive versions are identical', () => {
    const identical: SDAVersion[] = [
      v1,
      { ...v1, versionNumber: 2, createdAt: '2027-02-01T12:00:00.000Z' },
    ];
    const { container } = renderHistory({
      versions: identical,
      activeVersionNumber: 1,
    });
    const delta = Array.from(container.querySelectorAll('p')).find((p) =>
      (p.textContent ?? '').startsWith('IRR '),
    );
    expect(delta).toBeUndefined();
  });

  it('exposes dialog role and aria-modal on the modal root', () => {
    const { container } = renderHistory();
    const backdrop = backdropOf(container);
    expect(backdrop.getAttribute('role')).toBe('dialog');
    expect(backdrop.getAttribute('aria-modal')).toBe('true');
  });

  it('renders versions in chronological order (oldest first in DOM)', () => {
    const { container } = renderHistory();
    const labels = versionButtons(container).map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(labels).toEqual([
      'View SDA version 1',
      'View SDA version 2',
      'View SDA version 3',
    ]);
  });
});
