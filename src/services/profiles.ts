import { updateEmail, updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { ProfileInfo } from '@/components/safesphere/state';
import { auth, requireFirebase } from './firebase';

export async function getProfile(uid: string): Promise<ProfileInfo | null> {
  const { db } = requireFirebase();
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return { name: String(data.name ?? ''), email: String(data.email ?? ''), phone: String(data.phone ?? ''), photoUri: null };
}

export async function saveProfile(uid: string, profile: ProfileInfo) {
  const { db } = requireFirebase();
  if (!auth?.currentUser || auth.currentUser.uid !== uid) throw new Error('Sign in again before updating your profile.');
  if (auth.currentUser.email !== profile.email.trim()) await updateEmail(auth.currentUser, profile.email.trim());
  if (auth.currentUser.displayName !== profile.name.trim()) await updateProfile(auth.currentUser, { displayName: profile.name.trim() });
  await setDoc(doc(db, 'users', uid), {
    uid, name: profile.name.trim(), email: profile.email.trim(), emailLower: profile.email.trim().toLowerCase(), phone: profile.phone.trim(), updatedAt: serverTimestamp(),
  }, { merge: true });
}
