import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import type { ProfileInfo } from '@/components/safesphere/state';

import { db, ensureFirebaseConfigured } from './firebase';

function profileDocument(uid: string) {
  return doc(db, 'users', uid);
}

export async function createProfile(uid: string, profile: ProfileInfo) {
  ensureFirebaseConfigured();
  await setDoc(profileDocument(uid), {
    uid,
    name: profile.name.trim(),
    email: profile.email.trim(),
    phone: profile.phone.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function readProfile(uid: string): Promise<ProfileInfo | null> {
  ensureFirebaseConfigured();
  const snapshot = await getDoc(profileDocument(uid));
  if (!snapshot.exists()) return null;

  const data = snapshot.data();
  return {
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    // Photo URIs stay local to this device and are never written to Firestore.
    photoUri: null,
  };
}

export async function updateProfile(uid: string, profile: ProfileInfo) {
  ensureFirebaseConfigured();
  const reference = profileDocument(uid);
  const snapshot = await getDoc(reference);
  const fields = {
    uid,
    name: profile.name.trim(),
    email: profile.email.trim(),
    phone: profile.phone.trim(),
    updatedAt: serverTimestamp(),
  };

  if (snapshot.exists()) {
    await setDoc(reference, fields, { merge: true });
  } else {
    await setDoc(reference, {
      ...fields,
      createdAt: serverTimestamp(),
    });
  }
}
