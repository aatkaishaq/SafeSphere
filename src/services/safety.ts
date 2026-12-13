import { addDoc, arrayUnion, collection, doc, getDoc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { requireFirebase } from './firebase';
import { listContacts } from './contacts';
import type { JourneyFix } from '@/features/location/use-journey-location';

export async function sendSos(location: JourneyFix, journeyId?: string | null) {
  const { auth, db } = requireFirebase();
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before sending an SOS.');
  if (journeyId) {
    const journeyRef = doc(db, 'journeys', journeyId);
    const journey = await getDoc(journeyRef);
    if (!journey.exists() || journey.data().ownerUid !== user.uid || journey.data().status !== 'active') throw new Error('Your active journey could not be found.');
    const sharedWithUids = journey.data().sharedWithUids as string[];
    await updateDoc(journeyRef, { sosActive: true, latestLocation: location, updatedAt: serverTimestamp() });
    return { journeyId, recipientCount: sharedWithUids.length };
  }
  const contacts = (await listContacts(user.uid)).filter((contact) => contact.status === 'accepted' && contact.contactUid);
  const sharedWithUids = contacts.map((contact) => contact.contactUid!);
  const batch = writeBatch(db);
  const alertRef = doc(collection(db, 'sosAlerts'));
  const alertData = {
    ownerUid: user.uid,
    ownerName: user.displayName ?? 'SafeSphere user',
    sharedWithUids,
    location,
    status: 'active',
    createdAt: serverTimestamp(),
  };
  batch.set(alertRef, alertData);
  for (const contactUid of sharedWithUids) {
    batch.set(doc(db, 'users', contactUid, 'sosInbox', alertRef.id), { ...alertData, alertId: alertRef.id });
  }
  await batch.commit();
  return { alertId: alertRef.id, recipientCount: sharedWithUids.length };
}

export async function raiseJourneyAlert(journeyId: string, kind: 'deviation' | 'arrived') {
  const { auth, db } = requireFirebase();
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before updating a journey alert.');
  const journeyRef = doc(db, 'journeys', journeyId);
  const journey = await getDoc(journeyRef);
  if (!journey.exists() || journey.data().ownerUid !== user.uid || journey.data().status !== 'active') throw new Error('Your active journey could not be found.');
  const sharedWithUids = journey.data().sharedWithUids as string[];
  const update = kind === 'arrived'
    ? { status: 'completed', completionReason: 'arrived', finishedAt: serverTimestamp(), updatedAt: serverTimestamp() }
    : { deviationAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await updateDoc(journeyRef, update);
  await addDoc(collection(db, 'journeyAlerts'), { journeyId, ownerUid: user.uid, ownerName: user.displayName ?? 'A trusted contact', sharedWithUids, kind, createdAt: serverTimestamp() });
  return { ok: true };
}

export async function acknowledgeSos(journeyId: string) {
  const { auth, db } = requireFirebase();
  if (!auth.currentUser) throw new Error('Sign in to acknowledge this alert.');
  await updateDoc(doc(db, 'journeys', journeyId), { sosAcknowledgedByUids: arrayUnion(auth.currentUser.uid), updatedAt: serverTimestamp() });
  return { acknowledged: true };
}

export async function acknowledgeStandaloneSos(alertId: string) {
  const { auth, db } = requireFirebase();
  if (!auth.currentUser) throw new Error('Sign in to acknowledge this alert.');
  await updateDoc(doc(db, 'users', auth.currentUser.uid, 'sosInbox', alertId), { status: 'acknowledged', acknowledgedByUid: auth.currentUser.uid, acknowledgedAt: serverTimestamp() });
  return { acknowledged: true };
}

export function subscribeToSosAlert(alertId: string, onUpdate: (alert: { ownerUid: string; ownerName: string; location: JourneyFix } | null) => void) {
  const { db } = requireFirebase();
  return onSnapshot(doc(db, 'sosAlerts', alertId), (snapshot) => {
    if (!snapshot.exists()) { onUpdate(null); return; }
    const data = snapshot.data();
    onUpdate({ ownerUid: String(data.ownerUid ?? ''), ownerName: String(data.ownerName ?? 'Trusted contact'), location: data.location as JourneyFix });
  });
}

export type SharedSosAlert = { id: string; ownerUid: string; ownerName: string; location: JourneyFix; createdAt: number };
export function subscribeToSharedSosAlerts(uid: string, onUpdate: (alerts: SharedSosAlert[]) => void) {
  const { db } = requireFirebase();
  return onSnapshot(collection(db, 'users', uid, 'sosInbox'), (snapshot) => {
    onUpdate(snapshot.docs.filter((item) => item.data().status === 'active')
      .map((item) => {
        const data = item.data();
        return { id: item.id, ownerUid: String(data.ownerUid ?? ''), ownerName: String(data.ownerName ?? 'A trusted contact'), location: data.location as JourneyFix, createdAt: data.createdAt?.toMillis?.() ?? 0 };
      }).sort((a, b) => b.createdAt - a.createdAt));
  });
}
