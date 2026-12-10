// @vitest-environment jsdom
/**
 * VersionHistory DS-conformance tests.
 *
 * Asserts that every design-sensitive inline style on VersionHistory uses a CSS
 * custom property reference (var(--token)) rather than a hardcoded literal, and
 * that the rendered numeric strings come from the shared @/lib/format helpers.
 * This proves the component cannot drift off-spec without breaking these tests.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VersionHistory } from './VersionHistory';
import { formatPercent, formatRatio } from '@/lib/format';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type Party } from '@/schemas/Party';

// ── Fixtures ──────────────────────────────────────────────────────────────────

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

function renderHistory() {
  return render(
    <VersionHistory
      versions={versions}
      parties={parties}
      activeVersionNumber={v3.versionNumber}
      onClose={() => {}}
      onSelectVersion={() => {}}
    />,
  );
}

/** backdrop > modal card */
function modalCard(container: HTMLElement): HTMLElement {
  const backdrop = container.firstChild as HTMLElement;
  return backdrop.firstChild as HTMLElement;
}

describe('VersionHistory — design-system conformance', () => {
  it('AC-T1: modal card uses DS surface, radius, shadow tokens', () => {
    const { container } = renderHistory();
    const card = modalCard(container);
    expect(card.style.background).toBe('var(--color-surface)');
    expect(card.style.borderRadius).toBe('var(--radius)');
    expect(card.style.boxShadow).toBe('var(--shadow-3)');
  });

  it('AC-T2: modal title uses DS font-size token (no hardcoded px)', () => {
    const { container } = renderHistory();
    const h2 = container.querySelector('h2') as HTMLElement;
    expect(h2.style.fontSize).toBe('var(--font-size-lg)');
    expect(h2.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC-T3: lender status chip uses persona color token (no hardcoded hex)', () => {
    const { container } = renderHistory();
    // v1 is the lender underwriting version → its status chip color is the lender token.
    const chips = Array.from(
      container.querySelectorAll('span'),
    ) as HTMLElement[];
    const lenderChip = chips.find(
      (el) => el.style.color === 'var(--color-lender)',
    );
    expect(lenderChip).toBeDefined();
    expect(lenderChip!.style.color).toBe('var(--color-lender)');
    expect(lenderChip!.style.color).not.toMatch(/^#/);
  });

  it('AC-T4: status chip uses DS font-size + letter-spacing tokens', () => {
    const { container } = renderHistory();
    const chips = Array.from(
      container.querySelectorAll('span'),
    ) as HTMLElement[];
    const statusChip = chips.find(
      (el) => el.style.letterSpacing === 'var(--letter-spacing-caps)',
    ) as HTMLElement;
    expect(statusChip).toBeDefined();
    expect(statusChip.style.fontSize).toBe('var(--font-size-xs)');
    expect(statusChip.style.letterSpacing).toBe('var(--letter-spacing-caps)');
  });

  it('AC-T5: metric pill uses DS font-size token', () => {
    const { container } = renderHistory();
    const pill = Array.from(container.querySelectorAll('span')).find((el) =>
      (el.textContent ?? '').startsWith('IRR '),
    ) as HTMLElement;
    expect(pill).toBeDefined();
    expect(pill.style.fontSize).toBe('var(--font-size-xs)');
    expect(pill.style.fontSize).not.toMatch(/^\d+px$/);
  });

  it('AC-T6: delta paragraph uses success color token (no hardcoded hex)', () => {
    const { container } = renderHistory();
    const delta = Array.from(container.querySelectorAll('p')).find(
      (el) => el.style.color === 'var(--color-success)',
    ) as HTMLElement;
    expect(delta).toBeDefined();
    expect(delta.style.color).toBe('var(--color-success)');
    expect(delta.style.color).not.toMatch(/^#/);
  });

  it('AC-T7: numeric strings come from @/lib/format helpers', () => {
    const { container } = renderHistory();
    const text = container.textContent ?? '';
    // v2: irr 0.062 → 6.2%, em 1.85 → 1.85x
    expect(text).toContain(formatPercent(6.2, 1));
    expect(text).toContain(formatRatio(1.85, 2));
  });

  it('AC-T8: source file contains no hardcoded hex color literals', () => {
    const src = readFileSync(
      resolve(
        process.cwd(),
        'src/features/underwriting/VersionHistory.tsx',
      ),
      'utf8',
    );
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
  });

  it.fails('AC-T9: modal root exposes DS Dialog data-slot (future extension)', () => {
    const { container } = renderHistory();
    const card = modalCard(container);
    // DS Dialog primitive is not yet in the @rede/design-system barrel.
    // When it lands and VersionHistory consumes it, this assertion will pass.
    expect(card.getAttribute('data-slot')).toBe('dialog-content');
  });
});
