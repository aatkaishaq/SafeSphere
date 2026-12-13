import { addDoc, collection, doc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import type { SharedJourney } from '@/components/safesphere/state';
import { requireFirebase } from './firebase';

export type JourneyLocation = { latitude: number; longitude: number; accuracy: number | null; timestamp: number };

export async function createJourney(input: { destination: string; destinationPlaceId?: string; destinationLocation: { latitude: number; longitude: number }; ownerName: string; sharedWithUids: string[] }) {
  const { auth, db } = requireFirebase();
  if (!auth.currentUser) throw new Error('Sign in before starting a journey.');
  const ref = await addDoc(collection(db, 'journeys'), {
    ownerUid: auth.currentUser.uid,
    ownerName: input.ownerName,
    destination: input.destination,
    destinationPlaceId: input.destinationPlaceId ?? null,
    destinationLocation: input.destinationLocation,
    sharedWithUids: input.sharedWithUids,
    status: 'active', sosActive: false,
    startedAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateJourneyLocation(journeyId: string, location: JourneyLocation) {
  const { auth, db } = requireFirebase();
  if (!auth.currentUser) throw new Error('Sign in before sharing location.');
  await updateDoc(doc(db, 'journeys', journeyId), { latestLocation: location, updatedAt: serverTimestamp() });
}

export function subscribeToJourney(journeyId: string, onUpdate: (journey: SharedJourney) => void) {
  const { db } = requireFirebase();
  return onSnapshot(doc(db, 'journeys', journeyId), (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.data();
    onUpdate({ id: snapshot.id, traveller: '', origin: '', destination: String(data.destination ?? ''), eta: '', remaining: '', status: data.status === 'completed' ? 'completed' : 'active', sosActive: false });
  });
}

export async function finishJourney(journeyId: string, arrived = false) {
  const { db } = requireFirebase();
  await updateDoc(doc(db, 'journeys', journeyId), { status: 'completed', completionReason: arrived ? 'arrived' : 'ended', finishedAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

function toSharedJourney(id: string, data: Record<string, unknown>, viewerUid?: string): SharedJourney {
  const location = data.latestLocation as SharedJourney['latestLocation'];
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    traveller: String(data.ownerName ?? 'SafeSphere user'),
    origin: location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Waiting for location',
    destination: String(data.destination ?? 'Saved destination'),
    eta: '',
    remaining: '',
    status: data.status === 'completed' ? 'completed' : 'active',
    sosActive: data.sosActive === true && !(Array.isArray(data.sosAcknowledgedByUids) && data.sosAcknowledgedByUids.includes(viewerUid)),
    latestLocation: location ?? null,
    destinationLocation: data.destinationLocation as SharedJourney['destinationLocation'],
    destinationPlaceId: typeof data.destinationPlaceId === 'string' ? data.destinationPlaceId : undefined,
    deviationAt: (data.deviationAt as { toDate?: () => Date } | undefined)?.toDate?.() ?? null,
  };
}

export function subscribeToSharedJourneys(uid: string, onUpdate: (journeys: SharedJourney[]) => void) {
  const { db } = requireFirebase();
  return onSnapshot(query(collection(db, 'journeys'), where('sharedWithUids', 'array-contains', uid), where('status', '==', 'active')), (snapshot) => {
    onUpdate(snapshot.docs.map((item) => toSharedJourney(item.id, item.data(), uid)).filter((journey) => journey.status === 'active'));
  });
}

export type SharedJourneyAlert = { id: string; journeyId: string; ownerName: string; kind: 'arrived' | 'deviation'; createdAt: number };
export function subscribeToSharedJourneyAlerts(uid: string, onUpdate: (alerts: SharedJourneyAlert[]) => void) {
  const { db } = requireFirebase();
  return onSnapshot(query(collection(db, 'journeyAlerts'), where('sharedWithUids', 'array-contains', uid)), (snapshot) => {
    onUpdate(snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        journeyId: String(data.journeyId ?? ''),
        ownerName: String(data.ownerName ?? 'A trusted contact'),
        kind: data.kind === 'arrived' ? 'arrived' as const : 'deviation' as const,
        createdAt: data.createdAt?.toMillis?.() ?? 0,
      };
    }).sort((a, b) => b.createdAt - a.createdAt).slice(0, 10));
  });
}

export async function listJourneyHistory(uid: string) {
  const { db } = requireFirebase();
  const result = await getDocs(query(collection(db, 'journeys'), where('ownerUid', '==', uid), orderBy('startedAt', 'desc'), limit(20)));
  const rows = await Promise.all(result.docs.map(async (item) => {
    const data = item.data();
    const timestamp = data.finishedAt?.toMillis?.() ?? data.startedAt?.toMillis?.() ?? 0;
    const destination = typeof data.destination === 'string' ? data.destination : 'Saved destination';
    return {
    id: item.id,
    destination,
    when: timestamp ? new Date(timestamp).toLocaleString() : 'Date unavailable',
    stats: data.status === 'completed' ? 'Journey completed' : 'Journey active',
    traveller: String(data.ownerName ?? 'You'),
    kind: 'mine' as const,
    timestamp,
  }; }));
  return rows.sort((a, b) => b.timestamp - a.timestamp).map(({ timestamp: _timestamp, ...journey }) => journey);
}
