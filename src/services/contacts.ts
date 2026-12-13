import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import type { ContactInvitation, TrustedContact } from '@/components/safesphere/state';
import { requireFirebase } from './firebase';

export type SavedTrustedContact = TrustedContact & { id: string; status: 'pending' | 'accepted'; contactUid?: string };
const contactPath = (uid: string) => collection(requireFirebase().db, 'users', uid, 'trustedContacts');

export async function sendContactInvitation(fromUid: string, toUid: string, fromName: string, fromEmail: string, contact: TrustedContact) {
  const { db } = requireFirebase();
  if (!toUid.trim() || toUid === fromUid) throw new Error('Enter the other person’s SafeSphere ID.');
  const batch = writeBatch(db);
  const invitationRef = doc(collection(db, 'contactInvitations'));
  batch.set(invitationRef, {
    fromUid, fromName, fromEmail, toUid, status: 'pending', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', fromUid, 'trustedContacts', toUid), {
    ...contact, contactUid: toUid, status: 'pending', invitationId: invitationRef.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function listContacts(uid: string): Promise<SavedTrustedContact[]> {
  const { db } = requireFirebase();
  const [contacts, acceptedInvitations] = await Promise.all([
    getDocs(contactPath(uid)),
    getDocs(query(collection(db, 'contactInvitations'), where('fromUid', '==', uid), where('status', '==', 'accepted'))),
  ]);
  const accepted = new Map(acceptedInvitations.docs.map((item) => [String(item.data().toUid), item.id]));
  const updates = contacts.docs.flatMap((item) => {
    const invitationId = accepted.get(item.id);
    return invitationId && item.data().status !== 'accepted'
      ? [updateDoc(item.ref, { status: 'accepted', updatedAt: serverTimestamp() })]
      : [];
  });
  await Promise.all(updates);
  return contacts.docs.map((item) => {
    const data = item.data();
    const isAccepted = data.status === 'accepted' || accepted.has(item.id);
    return {
      id: item.id,
      name: String(data.name ?? ''), relationship: String(data.relationship ?? 'Trusted contact'),
      phone: String(data.phone ?? ''), email: String(data.email ?? ''),
      status: isAccepted ? 'accepted' : 'pending', contactUid: item.id,
    };
  });
}

export async function removeContact(uid: string, contactId: string) {
  const { db } = requireFirebase();
  const [sharedJourneys, ownedJourneys] = await Promise.all([
    getDocs(query(collection(db, 'journeys'), where('sharedWithUids', 'array-contains', uid), where('status', '==', 'active'))),
    getDocs(query(collection(db, 'journeys'), where('ownerUid', '==', uid), where('status', '==', 'active'))),
  ]);
  const updates = new Map<string, Promise<void>>();
  for (const item of sharedJourneys.docs) {
    const data = item.data();
    const revokeUid = data.ownerUid === uid ? contactId : uid;
    const sharedWithUids = (data.sharedWithUids as string[]).filter((id) => id !== revokeUid);
    if (sharedWithUids.length !== (data.sharedWithUids as string[]).length) {
      updates.set(item.id, updateDoc(item.ref, { sharedWithUids, updatedAt: serverTimestamp() }));
    }
  }
  for (const item of ownedJourneys.docs) {
    const data = item.data();
    const original = data.sharedWithUids as string[];
    if (original.includes(contactId)) {
      updates.set(item.id, updateDoc(item.ref, { sharedWithUids: original.filter((id) => id !== contactId), updatedAt: serverTimestamp() }));
    }
  }
  await Promise.all(updates.values());
  await deleteDoc(doc(db, 'users', uid, 'trustedContacts', contactId));
}

export function subscribeToIncomingInvitations(uid: string, onUpdate: (invitations: ContactInvitation[]) => void) {
  const { db } = requireFirebase();
  return onSnapshot(query(collection(db, 'contactInvitations'), where('toUid', '==', uid), where('status', '==', 'pending')), (snapshot) => {
    onUpdate(snapshot.docs.map((item) => ({
      id: item.id,
      fromUid: String(item.data().fromUid ?? ''),
      name: String(item.data().fromName ?? 'SafeSphere user'),
      relationship: 'Trusted contact',
      email: String(item.data().fromEmail ?? ''),
    })));
  });
}

export function subscribeToAcceptedOutgoingInvitations(uid: string, onUpdate: (contacts: SavedTrustedContact[]) => void) {
  const { db } = requireFirebase();
  return onSnapshot(query(collection(db, 'contactInvitations'), where('fromUid', '==', uid), where('status', '==', 'accepted')), () => {
    void listContacts(uid).then(onUpdate).catch(() => undefined);
  });
}

export async function respondToContactInvitation(invitationId: string, uid: string, accept: boolean) {
  const { db } = requireFirebase();
  const invitationRef = doc(db, 'contactInvitations', invitationId);
  const invitationSnapshot = await getDoc(invitationRef);
  if (!invitationSnapshot.exists()) throw new Error('This invitation is no longer available.');
  const invitation = invitationSnapshot.data();
  if (invitation.toUid !== uid || invitation.status !== 'pending') throw new Error('This invitation is no longer available.');
  const batch = writeBatch(db);
  batch.update(invitationRef, { status: accept ? 'accepted' : 'declined', updatedAt: serverTimestamp() });
  if (accept) {
    batch.set(doc(db, 'users', uid, 'trustedContacts', String(invitation.fromUid)), {
      name: String(invitation.fromName ?? 'SafeSphere user'), relationship: 'Trusted contact',
      email: String(invitation.fromEmail ?? ''), phone: '', contactUid: String(invitation.fromUid),
      status: 'accepted', invitationId, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
