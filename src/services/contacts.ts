import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import type { TrustedContact } from '@/components/safesphere/state';

import { db, ensureFirebaseConfigured } from './firebase';

export type TrustedContactRecord = TrustedContact & {
  id: string;
  status: 'pending' | 'accepted';
  contactUid?: string;
};

type EditableContactFields = Pick<TrustedContact, 'name' | 'relationship' | 'phone' | 'email'>;

function contactsCollection(uid: string) {
  return collection(db, 'users', uid, 'trustedContacts');
}

export async function addTrustedContact(uid: string, contact: EditableContactFields) {
  ensureFirebaseConfigured();
  const reference = await addDoc(contactsCollection(uid), {
    ...contact,
    name: contact.name.trim(),
    relationship: contact.relationship.trim(),
    phone: contact.phone.trim(),
    email: contact.email.trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function listTrustedContacts(uid: string): Promise<TrustedContactRecord[]> {
  ensureFirebaseConfigured();
  const snapshot = await getDocs(contactsCollection(uid));
  return snapshot.docs.map((contactSnapshot) => {
    const data = contactSnapshot.data();
    return {
      id: contactSnapshot.id,
      name: typeof data.name === 'string' ? data.name : '',
      relationship: typeof data.relationship === 'string' ? data.relationship : '',
      phone: typeof data.phone === 'string' ? data.phone : '',
      email: typeof data.email === 'string' ? data.email : '',
      status: data.status === 'accepted' ? 'accepted' : 'pending',
      ...(typeof data.contactUid === 'string' ? { contactUid: data.contactUid } : {}),
      photoUri: null,
    };
  });
}

export async function updateTrustedContact(
  uid: string,
  contactId: string,
  changes: Partial<EditableContactFields>,
) {
  ensureFirebaseConfigured();
  const allowedChanges: Partial<EditableContactFields> = {};
  if (changes.name !== undefined) allowedChanges.name = changes.name.trim();
  if (changes.relationship !== undefined) allowedChanges.relationship = changes.relationship.trim();
  if (changes.phone !== undefined) allowedChanges.phone = changes.phone.trim();
  if (changes.email !== undefined) allowedChanges.email = changes.email.trim();

  await setDoc(
    doc(contactsCollection(uid), contactId),
    { ...allowedChanges, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export async function removeTrustedContact(uid: string, contactId: string) {
  ensureFirebaseConfigured();
  await deleteDoc(doc(contactsCollection(uid), contactId));
}
