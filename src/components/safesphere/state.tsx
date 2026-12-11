import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type ThemeName = 'dark' | 'light' | 'pink';

export type ThemePalette = {
  background: string;
  white: string;
  navy: string;
  heading: string;
  text: string;
  muted: string;
  onNavy: string;
  teal: string;
  paleTeal: string;
  paleBlue: string;
  paleRed: string;
  red: string;
  border: string;
  map: string;
  green: string;
  mapRoad: string;
  mapPark: string;
  statusBarStyle: 'dark' | 'light';
};

export const themePalettes: Record<ThemeName, ThemePalette> = {
  light: {
    background: '#EEF2F4', white: '#FFFFFF', navy: '#091321', heading: '#091321', text: '#172433', muted: '#6E7D8F', onNavy: '#D9E1E9',
    teal: '#0A8785', paleTeal: '#DDF3EF', paleBlue: '#E8F1FA', paleRed: '#FFF0EF', red: '#D9353E',
    border: '#DCE4EA', map: '#EBF2ED', green: '#138A78', mapRoad: '#D1DED9', mapPark: '#D1E8D1', statusBarStyle: 'dark',
  },
  dark: {
    background: '#0B1424', white: '#17263B', navy: '#223956', heading: '#F4F7FB', text: '#F4F7FB', muted: '#A9B8CA', onNavy: '#D7E2EE',
    teal: '#23B89F', paleTeal: '#173A3D', paleBlue: '#1D3049', paleRed: '#41252C', red: '#FF6870',
    border: '#35465D', map: '#1A2936', green: '#23B89F', mapRoad: '#344653', mapPark: '#263D3B', statusBarStyle: 'light',
  },
  pink: {
    background: '#FFF1F5', white: '#FFFFFF', navy: '#9F3D6B', heading: '#9F3D6B', text: '#503344', muted: '#987587', onNavy: '#FFEAF2',
    teal: '#C94E83', paleTeal: '#FBE3EE', paleBlue: '#F8E8F0', paleRed: '#FCE4EC', red: '#C94770',
    border: '#F0CDDC', map: '#F7E9ED', green: '#C94E83', mapRoad: '#E7D1DA', mapPark: '#E6D5D8', statusBarStyle: 'dark',
  },
};

export type TrustedContact = {
  name: string;
  relationship: string;
  phone: string;
  email: string;
  photoUri?: string | null;
};

export type ContactInvitation = {
  id: string;
  name: string;
  relationship: string;
  email: string;
  photoUri?: string | null;
};

export type SharedJourney = {
  id: string;
  traveller: string;
  origin: string;
  destination: string;
  eta: string;
  remaining: string;
  status: 'active' | 'completed';
  sosActive: boolean;
  travellerPhotoUri?: string | null;
};

export type ProfileInfo = {
  name: string;
  email: string;
  phone: string;
  photoUri: string | null;
};

type AlertPreferences = {
  journeyUpdates: boolean;
  sosAlerts: boolean;
};

type DemoState = {
  destination: string;
  setDestination: (value: string) => void;
  contacts: TrustedContact[];
  addContact: (contact: TrustedContact) => void;
  profile: ProfileInfo;
  setProfile: (profile: ProfileInfo) => void;
  alertPreferences: AlertPreferences;
  setAlertPreference: (key: keyof AlertPreferences, enabled: boolean) => void;
  pendingContact: TrustedContact | null;
  setPendingContact: (contact: TrustedContact | null) => void;
  incomingInvitations: ContactInvitation[];
  acceptInvitation: (id: string) => void;
  declineInvitation: (id: string) => void;
  sharedContacts: ContactInvitation[];
  sharedJourneys: SharedJourney[];
  selectedSharedJourney: SharedJourney | null;
  selectSharedJourney: (id: string) => void;
  setSharedJourneySos: (id: string, active: boolean) => void;
  locationAllowed: boolean;
  setLocationAllowed: (value: boolean) => void;
  ownJourneyActive: boolean;
  setOwnJourneyActive: (value: boolean) => void;
  arrived: boolean;
  setArrived: (value: boolean) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  palette: ThemePalette;
};

const DemoStateContext = createContext<DemoState | null>(null);

export function SafeSphereProvider({ children }: { children: ReactNode }) {
  const [destination, setDestination] = useState('Packages Mall');
  const [contacts, setContacts] = useState<TrustedContact[]>([
    { name: 'Ammi', relationship: 'Primary contact', phone: '+92 3XX XXXXXXX', email: 'ammi@example.com' },
    { name: 'Abu', relationship: 'Family', phone: '+92 3XX XXXXXXX', email: 'abu@example.com' },
    { name: 'Sara Khan', relationship: 'Friend', phone: '+92 3XX XXXXXXX', email: 'sara@example.com' },
  ]);
  const [profile, setProfile] = useState<ProfileInfo>({
    name: 'Aatka Ishaq',
    email: 'aatka@example.com',
    phone: '',
    photoUri: null,
  });
  const [alertPreferences, setAlertPreferences] = useState<AlertPreferences>({
    journeyUpdates: true,
    sosAlerts: true,
  });
  const [pendingContact, setPendingContact] = useState<TrustedContact | null>(null);
  const [incomingInvitations, setIncomingInvitations] = useState<ContactInvitation[]>([
    { id: 'invite-hamza', name: 'Hamza Ali', relationship: 'Friend', email: 'hamza@example.com' },
  ]);
  const [sharedContacts, setSharedContacts] = useState<ContactInvitation[]>([]);
  const [sharedJourneys, setSharedJourneys] = useState<SharedJourney[]>([
    {
      id: 'journey-sara',
      traveller: 'Sara Khan',
      origin: 'Quaid-e-Azam Campus',
      destination: 'Gulberg III',
      eta: '8:15 PM',
      remaining: '12 min · 4.1 km',
      status: 'active',
      sosActive: false,
    },
  ]);
  const [selectedSharedJourneyId, setSelectedSharedJourneyId] = useState('journey-sara');
  const [locationAllowed, setLocationAllowed] = useState(false);
  const [ownJourneyActive, setOwnJourneyActive] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [theme, setTheme] = useState<ThemeName>('light');

  const value = useMemo(
    () => ({
      destination,
      setDestination,
      contacts,
      addContact: (contact: TrustedContact) => setContacts((current) => [...current, contact]),
      profile,
      setProfile,
      alertPreferences,
      setAlertPreference: (key: keyof AlertPreferences, enabled: boolean) => {
        setAlertPreferences((current) => ({ ...current, [key]: enabled }));
      },
      pendingContact,
      setPendingContact,
      incomingInvitations,
      acceptInvitation: (id: string) => {
        const invitation = incomingInvitations.find((item) => item.id === id);
        if (!invitation) return;
        setIncomingInvitations((current) => current.filter((item) => item.id !== id));
        setSharedContacts((current) => current.some((item) => item.id === id) ? current : [...current, invitation]);
      },
      declineInvitation: (id: string) => setIncomingInvitations((current) => current.filter((item) => item.id !== id)),
      sharedContacts,
      sharedJourneys,
      selectedSharedJourney: sharedJourneys.find((journey) => journey.id === selectedSharedJourneyId) ?? null,
      selectSharedJourney: (id: string) => setSelectedSharedJourneyId(id),
      setSharedJourneySos: (id: string, active: boolean) => {
        setSharedJourneys((current) =>
          current.map((journey) => journey.id === id ? { ...journey, sosActive: active } : journey)
        );
      },
      locationAllowed,
      setLocationAllowed,
      ownJourneyActive,
      setOwnJourneyActive,
      arrived,
      setArrived,
      theme,
      setTheme,
      palette: themePalettes[theme],
    }),
    [destination, contacts, profile, alertPreferences, pendingContact, incomingInvitations, sharedContacts, sharedJourneys, selectedSharedJourneyId, locationAllowed, ownJourneyActive, arrived, theme]
  );

  return <DemoStateContext.Provider value={value}>{children}</DemoStateContext.Provider>;
}

export function useSafeSphereDemo() {
  const state = useContext(DemoStateContext);
  if (!state) throw new Error('useSafeSphereDemo must be used inside SafeSphereProvider.');
  return state;
}
