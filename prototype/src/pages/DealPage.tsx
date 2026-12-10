import { Outlet, useParams, useNavigate, useRouterState } from '@tanstack/react-router';
import { PersonaSwitcher } from '@/components/PersonaSwitcher';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { StageIndicator } from '@/components/StageIndicator';
import { type Stage } from '@/schemas/Document';
import { usePersona } from '@/context/PersonaContext';
import { useTheme } from '@/context/ThemeContext';
import { projectDeal } from '@/lib/projectDeal';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { DealSummaryCard, Button } from '@rede/design-system';
import { toDealSeed } from '@/lib/toDealSeed';

// Tab definitions — no magic strings; path must match router.tsx route paths.
// The `to` value must exactly match the TanStack Router route path literal.
// The `segment` is the URL path segment used for active-tab detection.
const TABS = [
  { id: 'sourcing',               to: '/deal/$dealId/sourcing',               segment: 'sourcing',               label: 'Sourcing' },
  { id: 'loi',                    to: '/deal/$dealId/loi',                    segment: 'loi',                    label: 'LOI' },
  { id: 'sourcing-loi',           to: '/deal/$dealId/sourcing-loi',           segment: 'sourcing-loi',           label: 'Sourcing + LOI' },
  { id: 'underwriting',           to: '/deal/$dealId/underwriting',           segment: 'underwriting',           label: 'Underwriting' },
  { id: 'dd',                     to: '/deal/$dealId/dd',                     segment: 'dd',                     label: 'Due Diligence' },
  { id: 'closing',                to: '/deal/$dealId/closing',                segment: 'closing',                label: 'Closing' },
  { id: 'capital-raise',          to: '/deal/$dealId/capital-raise',          segment: 'capital-raise',          label: 'Capital Raise' },
  { id: 'asset-management-exit',  to: '/deal/$dealId/asset-management-exit',  segment: 'asset-management-exit',  label: 'AM + Exit' },
] as const;

type TabId = typeof TABS[number]['id'];

// Route path literal union — matches the `to` fields above.
type TabRoute = typeof TABS[number]['to'];

// Bridgewater Flats is in DD stage (hardcoded for P10)
const DEAL_CURRENT_STAGE: Stage = 'dd';

export function DealPage() {
  const { dealId } = useParams({ from: '/deal/$dealId' });
  const navigate = useNavigate();
  const { viewer } = usePersona();
  const { resolved } = useTheme();
  const projectedDeal = projectDeal(bridgewaterFlats, viewer);
  const dealSeed = toDealSeed(projectedDeal, DEAL_CURRENT_STAGE);

  // TanStack Router provides current location state; use it for active tab detection.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const activeTab = (TABS.find((t) => pathname.endsWith(`/${t.segment}`))?.id ?? 'dd') as TabId;

  function handleTabClick(to: TabRoute): void {
    void navigate({ to, params: { dealId } });
  }

  return (
    <div
      data-ds-root
      data-theme={resolved}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        background: 'var(--color-bg)',
        color: 'var(--color-text)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* ── Header Chrome ── */}
      <header
        style={{
          background: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          padding: 'var(--spacing-md) var(--spacing-lg)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-md)',
        }}
      >
        {/* Deal summary card — name, address, status pill, KPIs, parties */}
        <DealSummaryCard deal={dealSeed} />

        {/* Stage indicator row */}
        <StageIndicator currentStage={DEAL_CURRENT_STAGE} />

        {/* Persona switcher + theme switcher */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 'var(--spacing-md)',
          }}
        >
          <PersonaSwitcher />
          <ThemeSwitcher />
        </div>
      </header>

      {/* ── Tab Navigation ── */}
      <nav
        role="tablist"
        aria-label="Deal stage tabs"
        style={{
          background: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          padding: '0 var(--spacing-lg)',
          display: 'flex',
          gap: '0',
          overflowX: 'auto',
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <Button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              variant="tab"
              onClick={() => handleTabClick(tab.to)}
            >
              {tab.label}
            </Button>
          );
        })}
      </nav>

      {/* ── Main Content (router outlet) ── */}
      <main
        role="tabpanel"
        style={{
          flex: 1,
          overflow: 'auto',
          background: 'var(--color-bg)',
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}
