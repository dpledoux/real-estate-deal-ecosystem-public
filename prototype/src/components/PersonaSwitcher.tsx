import { usePersona, LP_PARTIES } from '@/context/PersonaContext';
import { type Role } from '@/schemas/Role';

// Exhaustive mapping: every Role gets a label + CSS token color
const PERSONA_CONFIG = [
  { role: 'sponsor' as const, label: 'Sponsor / GP', colorVar: '--color-sponsor' },
  { role: 'lp' as const, label: 'LP Investor', colorVar: '--color-investor' },
  { role: 'broker' as const, label: 'Broker', colorVar: '--color-broker' },
  { role: 'lender' as const, label: 'Lender', colorVar: '--color-lender' },
  { role: 'attorney' as const, label: 'Attorney', colorVar: '--color-attorney' },
  { role: 'title' as const, label: 'Title', colorVar: '--color-title' },
] satisfies Array<{ role: Role; label: string; colorVar: string }>;

export function PersonaSwitcher() {
  const { viewer, setRole, setLpPartyId } = usePersona();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
      {/* Persona buttons */}
      <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
        {PERSONA_CONFIG.map((p) => {
          const isActive = viewer.role === p.role;
          return (
            <button
              key={p.role}
              type="button"
              onClick={() => setRole(p.role)}
              style={{
                padding: 'var(--spacing-xs) var(--spacing-sm)',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${isActive ? `var(${p.colorVar})` : 'var(--color-border)'}`,
                background: isActive ? `var(${p.colorVar})` : 'var(--color-surface-2)',
                color: isActive ? 'var(--color-bg)' : 'var(--color-text-muted)',
                fontWeight: isActive ? '600' : '400',
                fontSize: '13px',
                cursor: 'pointer',
                transition: `background var(--duration-fast), color var(--duration-fast)`,
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* LP sub-select: only shown when LP role is active */}
      {viewer.role === 'lp' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-dim)' }}>Viewing as:</span>
          <select
            value={viewer.partyId}
            onChange={(e) => setLpPartyId(e.target.value)}
            style={{
              background: 'var(--color-surface-2)',
              color: 'var(--color-text)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xs)',
              padding: '2px var(--spacing-sm)',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            {LP_PARTIES.map((lp) => (
              <option key={lp.id} value={lp.id}>
                {lp.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
