import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';

import {
  getFriendlyAuthError,
  registerWithEmail,
  resetPassword as sendPasswordReset,
  signInWithEmail,
  signOut as signOutFromFirebase,
  subscribeToAuthState,
} from '@/services/auth';
import { createProfile, readProfile, updateProfile } from '@/services/profiles';
import {
  addTrustedContact,
  listTrustedContacts,
  removeTrustedContact,
  updateTrustedContact,
} from '@/services/contacts';
import {
  createJourney,
  finishJourney as finishJourneyRecord,
  type JourneyStartInput,
} from '@/services/journeys';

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
  id?: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  status: 'pending' | 'accepted';
  contactUid?: string;
  photoUri?: string | null;
};

export type JourneyLocation = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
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
  ownerUid?: string;
  sharedWithUids?: string[];
  latestLocation?: JourneyLocation | null;
  travellerPhotoUri?: string | null;
  startedAt?: Date | null;
  finishedAt?: Date | null;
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
  authUser: User | null;
  authLoading: boolean;
  registerAccount: (profile: ProfileInfo, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  saveProfile: (profile: ProfileInfo) => Promise<void>;
  destination: string;
  setDestination: (value: string) => void;
  contacts: TrustedContact[];
  addContact: (contact: TrustedContact) => Promise<void>;
  updateContact: (contactId: string, changes: Pick<TrustedContact, 'name' | 'relationship' | 'phone' | 'email'>) => Promise<void>;
  removeContact: (contactId: string) => Promise<void>;
  profile: ProfileInfo;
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
  pendingJourney: JourneyStartInput | null;
  setPendingJourney: (journey: JourneyStartInput | null) => void;
  startJourney: (input: JourneyStartInput) => Promise<string>;
  finishOwnJourney: (arrivedSafely: boolean) => Promise<void>;
  arrived: boolean;
  setArrived: (value: boolean) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  palette: ThemePalette;
};

const DemoStateContext = createContext<DemoState | null>(null);

export function SafeSphereProvider({ children }: { children: ReactNode }) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [destination, setDestination] = useState('Packages Mall');
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [profile, setProfile] = useState<ProfileInfo>({
    name: '',
    email: '',
    phone: '',
    photoUri: null,
  });
  const [alertPreferences, setAlertPreferences] = useState<AlertPreferences>({
    journeyUpdates: true,
    sosAlerts: true,
  });
  const [pendingContact, setPendingContact] = useState<TrustedContact | null>(null);
  const [incomingInvitations, setIncomingInvitations] = useState<ContactInvitation[]>([]);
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
  const [ownJourneyId, setOwnJourneyId] = useState<string | null>(null);
  const [pendingJourney, setPendingJourney] = useState<JourneyStartInput | null>(null);
  const [arrived, setArrived] = useState(false);
  const [theme, setTheme] = useState<ThemeName>('light');
  const journeyStartRequest = useRef<Promise<string> | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToAuthState(
      async (user) => {
        if (!active) return;
        setAuthUser(user);
        setOwnJourneyId(null);
        setOwnJourneyActive(false);
        setPendingJourney(null);
        try {
          const [savedProfile, savedContacts] = user
            ? await Promise.all([readProfile(user.uid), listTrustedContacts(user.uid)])
            : [null, [] as TrustedContact[]];
          if (!active) return;
          setContacts(savedContacts);
          setProfile(savedProfile ?? {
            name: user?.displayName ?? '',
            email: user?.email ?? '',
            phone: '',
            photoUri: null,
          });
        } catch {
          if (active) {
            setContacts([]);
            setProfile({
              name: user?.displayName ?? '',
              email: user?.email ?? '',
              phone: '',
              photoUri: null,
            });
          }
        } finally {
          if (active) setAuthLoading(false);
        }
      },
      () => {
        if (active) setAuthLoading(false);
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const registerAccount = useCallback(async (newProfile: ProfileInfo, password: string) => {
    const credential = await registerWithEmail(newProfile.email, password);
    try {
      await createProfile(credential.user.uid, newProfile);
      setAuthUser(credential.user);
      setProfile(newProfile);
    } catch (error) {
      throw new Error(
        `Your account was created, but your profile could not be saved. ${getFriendlyAuthError(error)} You can sign in and try again.`,
      );
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const signOut = useCallback(async () => {
    await signOutFromFirebase();
    setAuthUser(null);
    setProfile({ name: '', email: '', phone: '', photoUri: null });
    setContacts([]);
    setOwnJourneyId(null);
    setOwnJourneyActive(false);
    setPendingJourney(null);
  }, []);

  const resetPassword = useCallback((email: string) => sendPasswordReset(email), []);

  const saveProfile = useCallback(async (nextProfile: ProfileInfo) => {
    if (!authUser) throw new Error('Sign in to update your profile.');
    await updateProfile(authUser.uid, nextProfile);
    setProfile(nextProfile);
  }, [authUser]);

  const startJourney = useCallback((input: JourneyStartInput) => {
    if (ownJourneyId && ownJourneyActive) return Promise.resolve(ownJourneyId);
    if (journeyStartRequest.current) return journeyStartRequest.current;

    const request = createJourney(input)
      .then((journeyId) => {
        setOwnJourneyId(journeyId);
        setOwnJourneyActive(true);
        return journeyId;
      })
      .finally(() => {
        journeyStartRequest.current = null;
      });
    journeyStartRequest.current = request;
    return request;
  }, [ownJourneyActive, ownJourneyId]);

  const finishOwnJourney = useCallback(async (arrivedSafely: boolean) => {
    if (!ownJourneyId) throw new Error('There is no active journey to finish.');
    await finishJourneyRecord(ownJourneyId);
    setArrived(arrivedSafely);
    setOwnJourneyActive(false);
    setOwnJourneyId(null);
  }, [ownJourneyId]);

  const addContact = useCallback(async (contact: TrustedContact) => {
    if (!authUser) throw new Error('Sign in to save trusted contacts.');
    const id = await addTrustedContact(authUser.uid, contact);
    setContacts((current) => [...current, { ...contact, id, status: 'pending' }]);
  }, [authUser]);

  const updateContact = useCallback(async (
    contactId: string,
    changes: Pick<TrustedContact, 'name' | 'relationship' | 'phone' | 'email'>,
  ) => {
    if (!authUser) throw new Error('Sign in to update trusted contacts.');
    await updateTrustedContact(authUser.uid, contactId, changes);
    setContacts((current) => current.map((contact) =>
      contact.id === contactId ? { ...contact, ...changes } : contact,
    ));
  }, [authUser]);

  const removeContact = useCallback(async (contactId: string) => {
    if (!authUser) throw new Error('Sign in to remove trusted contacts.');
    await removeTrustedContact(authUser.uid, contactId);
    setContacts((current) => current.filter((contact) => contact.id !== contactId));
  }, [authUser]);

  const value = useMemo(
    () => ({
      authUser,
      authLoading,
      registerAccount,
      signIn,
      signOut,
      resetPassword,
      saveProfile,
      destination,
      setDestination,
      contacts,
      addContact,
      updateContact,
      removeContact,
      profile,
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
      pendingJourney,
      setPendingJourney,
      startJourney,
      finishOwnJourney,
      arrived,
      setArrived,
      theme,
      setTheme,
      palette: themePalettes[theme],
    }),
    [authUser, authLoading, registerAccount, signIn, signOut, resetPassword, saveProfile, addContact, updateContact, removeContact, destination, contacts, profile, alertPreferences, pendingContact, incomingInvitations, sharedContacts, sharedJourneys, selectedSharedJourneyId, locationAllowed, ownJourneyActive, pendingJourney, startJourney, finishOwnJourney, arrived, theme]
  );

  return <DemoStateContext.Provider value={value}>{children}</DemoStateContext.Provider>;
}

export function useSafeSphereDemo() {
  const state = useContext(DemoStateContext);
  if (!state) throw new Error('useSafeSphereDemo must be used inside SafeSphereProvider.');
  return state;
}
