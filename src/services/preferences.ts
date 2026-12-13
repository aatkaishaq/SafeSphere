import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { requireFirebase } from './firebase';

export type NotificationPreferences = { journeyUpdates: boolean; sosAlerts: boolean };
const defaults: NotificationPreferences = { journeyUpdates: true, sosAlerts: true };

export async function getNotificationPreferences(uid: string): Promise<NotificationPreferences> {
  const { db } = requireFirebase();
  const snapshot = await getDoc(doc(db, 'users', uid, 'settings', 'notifications'));
  return snapshot.exists() ? { journeyUpdates: snapshot.data().journeyUpdates !== false, sosAlerts: snapshot.data().sosAlerts !== false } : defaults;
}

export async function saveNotificationPreference(uid: string, key: keyof NotificationPreferences, enabled: boolean) {
  const { db } = requireFirebase();
  await setDoc(doc(db, 'users', uid, 'settings', 'notifications'), { [key]: enabled, updatedAt: serverTimestamp() }, { merge: true });
}
