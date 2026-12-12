import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

import type { JourneyLocation, SharedJourney } from '@/components/safesphere/state';

import { auth, db, ensureFirebaseConfigured } from './firebase';

export type { JourneyLocation };

export type JourneyStartInput = {
  destination: string;
  sharedWithUids: string[];
};

export type JourneyHistoryRecord = SharedJourney & {
  startedAt: Date | null;
  finishedAt: Date | null;
};

function requireSignedInUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to use journey sharing.');
  return uid;
}

function journeysCollection() {
  return collection(db, 'journeys');
}

function journeyDocument(journeyId: string) {
  return doc(db, 'journeys', journeyId);
}

export async function createJourney(input: JourneyStartInput): Promise<string> {
  ensureFirebaseConfigured();
  const ownerUid = requireSignedInUid();
  const destination = input.destination.trim();
  if (!destination) throw new Error('Choose a destination before starting your journey.');
  const sharedWithUids = [...new Set(input.sharedWithUids)].filter((uid) => uid !== ownerUid);
  const reference = await addDoc(journeysCollection(), {
    ownerUid,
    traveller: auth.currentUser?.displayName || 'SafeSphere user',
    destination,
    status: 'active',
    sharedWithUids,
    latestLocation: null,
    startedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

function mapJourney(
  id: string,
  data: Record<string, unknown>,
): JourneyHistoryRecord {
  const rawLocation = data.latestLocation;
  const location =
    typeof rawLocation === 'object' &&
    rawLocation !== null &&
    'latitude' in rawLocation &&
    'longitude' in rawLocation &&
    'accuracy' in rawLocation &&
    'timestamp' in rawLocation &&
    typeof rawLocation.latitude === 'number' &&
    typeof rawLocation.longitude === 'number' &&
    (typeof rawLocation.accuracy === 'number' || rawLocation.accuracy === null) &&
    typeof rawLocation.timestamp === 'number'
      ? {
          latitude: rawLocation.latitude,
          longitude: rawLocation.longitude,
          accuracy: rawLocation.accuracy,
          timestamp: rawLocation.timestamp,
        }
      : null;
  const sharedWithUids = Array.isArray(data.sharedWithUids)
    ? data.sharedWithUids.filter((uid): uid is string => typeof uid === 'string')
    : [];
  const startedAt = data.startedAt instanceof Timestamp ? data.startedAt.toDate() : null;
  const finishedAt = data.finishedAt instanceof Timestamp ? data.finishedAt.toDate() : null;

  return {
    id,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    sharedWithUids,
    latestLocation: location,
    traveller: typeof data.traveller === 'string' ? data.traveller : 'Traveller',
    origin: location
      ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
      : 'Location not reported',
    destination: typeof data.destination === 'string' ? data.destination : 'Destination unavailable',
    eta: '—',
    remaining: location ? 'Latest location received' : 'No live progress available',
    status: data.status === 'completed' ? 'completed' : 'active',
    sosActive: false,
    startedAt,
    finishedAt,
  };
}

export function subscribeToUserJourneys(
  uid: string,
  onUpdate: (journeys: JourneyHistoryRecord[]) => void,
  onError: (error: Error) => void,
): () => void {
  ensureFirebaseConfigured();
  if (requireSignedInUid() !== uid) {
    throw new Error('Sign in to view your journeys.');
  }

  const ownQuery = query(journeysCollection(), where('ownerUid', '==', uid));
  const sharedQuery = query(journeysCollection(), where('sharedWithUids', 'array-contains', uid));
  let ownDocuments: JourneyHistoryRecord[] | null = null;
  let sharedDocuments: JourneyHistoryRecord[] | null = null;
  const emit = () => {
    if (!ownDocuments || !sharedDocuments) return;
    const journeysById = new Map<string, JourneyHistoryRecord>();
    for (const journey of [...ownDocuments, ...sharedDocuments]) {
      journeysById.set(journey.id, journey);
    }
    onUpdate(
      [...journeysById.values()].sort(
          (left, right) =>
            ((right.finishedAt ?? right.startedAt)?.getTime() ?? 0) -
            ((left.finishedAt ?? left.startedAt)?.getTime() ?? 0),
      ),
    );
  };
  const ownUnsubscribe = onSnapshot(
    ownQuery,
    (snapshot) => {
      ownDocuments = snapshot.docs.map((item) => mapJourney(item.id, item.data()));
      emit();
    },
    onError,
  );
  const sharedUnsubscribe = onSnapshot(
    sharedQuery,
    (snapshot) => {
      sharedDocuments = snapshot.docs.map((item) => mapJourney(item.id, item.data()));
      emit();
    },
    onError,
  );

  return () => {
    ownUnsubscribe();
    sharedUnsubscribe();
  };
}

export async function updateJourneyLocation(
  journeyId: string,
  location: JourneyLocation,
): Promise<void> {
  ensureFirebaseConfigured();
  requireSignedInUid();
  await updateDoc(journeyDocument(journeyId), {
    latestLocation: {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      timestamp: location.timestamp,
    },
    updatedAt: serverTimestamp(),
  });
}

export function subscribeToJourney(
  journeyId: string,
  onUpdate: (journey: SharedJourney) => void,
): () => void {
  ensureFirebaseConfigured();
  requireSignedInUid();
  return onSnapshot(journeyDocument(journeyId), (snapshot) => {
    if (!snapshot.exists()) return;
    onUpdate(mapJourney(snapshot.id, snapshot.data()));
  });
}

export async function finishJourney(journeyId: string): Promise<void> {
  ensureFirebaseConfigured();
  requireSignedInUid();
  await updateDoc(journeyDocument(journeyId), {
    status: 'completed',
    finishedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
