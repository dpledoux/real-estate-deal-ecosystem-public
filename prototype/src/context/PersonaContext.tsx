import { createContext, useContext, useState, type ReactNode } from 'react';
import { type Role, type Viewer } from '@/schemas/Role';

// Canonical LP party IDs (Bridgewater Flats fixture)
// eslint-disable-next-line react-refresh/only-export-components -- constants colocated with PersonaProvider by design
export const LP_PARTIES = [
  { id: '550e8400-e29b-41d4-a716-446655440010', label: 'Sunrise Capital Partners' },
  { id: '550e8400-e29b-41d4-a716-446655440011', label: 'Chen Family Office' },
  { id: '550e8400-e29b-41d4-a716-446655440012', label: 'Harrington Ventures LLC' },
  { id: '550e8400-e29b-41d4-a716-446655440013', label: 'Patel & Mehta Investments' },
  { id: '550e8400-e29b-41d4-a716-446655440014', label: 'Ridgemont Capital LLC' },
] as const;

// Canonical sponsor party ID (Marcus Delgado)
export const SPONSOR_PARTY_ID = '550e8400-e29b-41d4-a716-446655440001';

// Default LP partyId — Sunrise Capital Partners
const DEFAULT_LP_PARTY_ID = LP_PARTIES[0].id;

export interface PersonaContextType {
  viewer: Viewer;
  setRole: (role: Role) => void;
  setLpPartyId: (partyId: string) => void;
}

// eslint-disable-next-line react-refresh/only-export-components -- context colocated with PersonaProvider by design
export const PersonaContext = createContext<PersonaContextType | undefined>(undefined);

export function PersonaProvider({ children }: { children: ReactNode }) {
  const [viewer, setViewer] = useState<Viewer>({
    role: 'sponsor',
    partyId: SPONSOR_PARTY_ID,
  });

  const setRole = (role: Role) => {
    // When switching to LP, default to first LP; all others use the sponsor party ID as placeholder
    const partyId = role === 'lp' ? DEFAULT_LP_PARTY_ID : SPONSOR_PARTY_ID;
    setViewer({ role, partyId });
  };

  const setLpPartyId = (partyId: string) => {
    setViewer(prev => ({ ...prev, partyId }));
  };

  return (
    <PersonaContext.Provider value={{ viewer, setRole, setLpPartyId }}>
      {children}
    </PersonaContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- hook colocated with PersonaProvider by design
export function usePersona(): PersonaContextType {
  const ctx = useContext(PersonaContext);
  if (ctx === undefined) {
    throw new Error('usePersona must be used within a PersonaProvider');
  }
  return ctx;
}
