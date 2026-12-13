import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { subscribeToAuth } from '@/services/auth';
import { getProfile } from '@/services/profiles';
import { listContacts, subscribeToAcceptedOutgoingInvitations, subscribeToIncomingInvitations, type SavedTrustedContact } from '@/services/contacts';
import type { DrivingRoute, MapDestination } from '@/services/maps';
import { subscribeToSharedJourneys, subscribeToSharedJourneyAlerts, type SharedJourneyAlert } from '@/services/journeys';
import { subscribeToSharedSosAlerts, type SharedSosAlert } from '@/services/safety';
import { getNotificationPreferences, saveNotificationPreference } from '@/services/preferences';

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
  id?: string;
  status?: 'pending' | 'accepted';
  contactUid?: string;
};

export type ContactInvitation = {
  id: string;
  fromUid?: string;
  name: string;
  relationship: string;
  email: string;
  photoUri?: string | null;
};

export type SharedJourney = {
  id: string;
  ownerUid?: string;
  traveller: string;
  origin: string;
  destination: string;
  eta: string;
  remaining: string;
  status: 'active' | 'completed';
  sosActive: boolean;
  destinationPlaceId?: string;
  latestLocation?: { latitude: number; longitude: number; accuracy: number | null; timestamp: number } | null;
  destinationLocation?: { latitude: number; longitude: number };
  deviationAt?: Date | null;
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
  user: User | null;
  authReady: boolean;
  refreshContacts: () => Promise<void>;
  destination: string;
  setDestination: (value: string) => void;
  selectedDestination: MapDestination | null;
  setSelectedDestination: (value: MapDestination | null) => void;
  plannedRoute: DrivingRoute | null;
  setPlannedRoute: (value: DrivingRoute | null) => void;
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
  incomingJourneyAlerts: SharedJourneyAlert[];
  incomingSosAlerts: SharedSosAlert[];
  selectedSharedJourney: SharedJourney | null;
  selectSharedJourney: (id: string) => void;
  locationAllowed: boolean;
  setLocationAllowed: (value: boolean) => void;
  ownJourneyActive: boolean;
  setOwnJourneyActive: (value: boolean) => void;
  journeySharedWithUids: string[];
  setJourneySharedWithUids: (uids: string[]) => void;
  activeJourneyId: string | null;
  setActiveJourneyId: (id: string | null) => void;
  arrived: boolean;
  setArrived: (value: boolean) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  palette: ThemePalette;
};

const DemoStateContext = createContext<DemoState | null>(null);

export function SafeSphereProvider({ children }: { children: ReactNode }) {
  const [destination, setDestination] = useState('Packages Mall');
  const [selectedDestination, setSelectedDestination] = useState<MapDestination | null>(null);
  const [plannedRoute, setPlannedRoute] = useState<DrivingRoute | null>(null);
  const [contacts, setContacts] = useState<SavedTrustedContact[]>([]);
  const [profile, setProfile] = useState<ProfileInfo>({ name: '', email: '', phone: '', photoUri: null });
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [alertPreferences, setAlertPreferences] = useState<AlertPreferences>({
    journeyUpdates: true,
    sosAlerts: true,
  });
  const [pendingContact, setPendingContact] = useState<TrustedContact | null>(null);
  const [incomingInvitations, setIncomingInvitations] = useState<ContactInvitation[]>([]);
  const [sharedJourneys, setSharedJourneys] = useState<SharedJourney[]>([]);
  const [incomingJourneyAlerts, setIncomingJourneyAlerts] = useState<SharedJourneyAlert[]>([]);
  const [incomingSosAlerts, setIncomingSosAlerts] = useState<SharedSosAlert[]>([]);
  /*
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
  */
  const [selectedSharedJourneyId, setSelectedSharedJourneyId] = useState('');
  const [locationAllowed, setLocationAllowed] = useState(false);
  const [ownJourneyActive, setOwnJourneyActive] = useState(false);
  const [journeySharedWithUids, setJourneySharedWithUids] = useState<string[]>([]);
  const [activeJourneyId, setActiveJourneyId] = useState<string | null>(null);
  const [arrived, setArrived] = useState(false);
  const [theme, setTheme] = useState<ThemeName>('light');

  useEffect(() => {
    let generation = 0;
    const unsubscribe = subscribeToAuth(async (nextUser) => {
      const currentGeneration = ++generation;
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile({ name: '', email: '', phone: '', photoUri: null });
        setContacts([]);
        setAlertPreferences({ journeyUpdates: true, sosAlerts: true });
        setSharedJourneys([]);
        setIncomingJourneyAlerts([]);
        setIncomingSosAlerts([]);
        setIncomingInvitations([]);
        return;
      }
      try {
        const [saved, savedContacts, savedPreferences] = await Promise.all([
          getProfile(nextUser.uid), listContacts(nextUser.uid), getNotificationPreferences(nextUser.uid),
        ]);
        if (currentGeneration !== generation) return;
        setProfile(saved ?? { name: nextUser.displayName ?? '', email: nextUser.email ?? '', phone: '', photoUri: null });
        setContacts(savedContacts);
        setAlertPreferences(savedPreferences);
      } catch {
        if (currentGeneration === generation) setProfile({ name: nextUser.displayName ?? '', email: nextUser.email ?? '', phone: '', photoUri: null });
      }
    });
    return () => { generation += 1; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!user) return;
    const stopJourneys = subscribeToSharedJourneys(user.uid, setSharedJourneys);
    const stopInvitations = subscribeToIncomingInvitations(user.uid, setIncomingInvitations);
    const stopAcceptedInvitations = subscribeToAcceptedOutgoingInvitations(user.uid, setContacts);
    const stopJourneyAlerts = subscribeToSharedJourneyAlerts(user.uid, setIncomingJourneyAlerts);
    const stopSosAlerts = subscribeToSharedSosAlerts(user.uid, setIncomingSosAlerts);
    return () => { stopJourneys(); stopInvitations(); stopAcceptedInvitations(); stopJourneyAlerts(); stopSosAlerts(); };
  }, [user]);

  const refreshContacts = useCallback(async () => {
    if (user) setContacts(await listContacts(user.uid));
  }, [user]);
  const acceptedContacts = contacts.filter((contact) => contact.status === 'accepted' && contact.contactUid).map((contact) => ({
    id: contact.contactUid!, name: contact.name, relationship: contact.relationship, email: contact.email, photoUri: contact.photoUri,
  }));

  const value = useMemo(
    () => ({
      user,
      authReady,
      refreshContacts,
      destination,
      setDestination,
      selectedDestination,
      setSelectedDestination,
      plannedRoute,
      setPlannedRoute,
      contacts,
      addContact: (contact: TrustedContact) => setContacts((current) => [...current, { ...contact, id: `${Date.now()}`, status: 'pending' }]),
      profile,
      setProfile,
      alertPreferences,
      setAlertPreference: (key: keyof AlertPreferences, enabled: boolean) => {
        setAlertPreferences((current) => ({ ...current, [key]: enabled }));
        if (user) void saveNotificationPreference(user.uid, key, enabled).catch(() => undefined);
      },
      pendingContact,
      setPendingContact,
      incomingInvitations,
      acceptInvitation: (id: string) => {
        const invitation = incomingInvitations.find((item) => item.id === id);
        if (!invitation) return;
        setIncomingInvitations((current) => current.filter((item) => item.id !== id));
      },
      declineInvitation: (id: string) => setIncomingInvitations((current) => current.filter((item) => item.id !== id)),
      sharedContacts: acceptedContacts,
      sharedJourneys,
      incomingJourneyAlerts,
      incomingSosAlerts,
      selectedSharedJourney: sharedJourneys.find((journey) => journey.id === selectedSharedJourneyId) ?? null,
      selectSharedJourney: (id: string) => setSelectedSharedJourneyId(id),
      locationAllowed,
      setLocationAllowed,
      ownJourneyActive,
      setOwnJourneyActive,
      journeySharedWithUids,
      setJourneySharedWithUids,
      activeJourneyId,
      setActiveJourneyId,
      arrived,
      setArrived,
      theme,
      setTheme,
      palette: themePalettes[theme],
    }),
    [user, authReady, refreshContacts, destination, selectedDestination, plannedRoute, contacts, profile, alertPreferences, pendingContact, incomingInvitations, acceptedContacts, sharedJourneys, incomingJourneyAlerts, incomingSosAlerts, selectedSharedJourneyId, locationAllowed, ownJourneyActive, journeySharedWithUids, activeJourneyId, arrived, theme]
  );

  return <DemoStateContext.Provider value={value}>{children}</DemoStateContext.Provider>;
}

export function useSafeSphereDemo() {
  const state = useContext(DemoStateContext);
  if (!state) throw new Error('useSafeSphereDemo must be used inside SafeSphereProvider.');
  return state;
}
