import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, requireFirebase } from './firebase';

export function subscribeToAuth(callback: (user: User | null) => void) {
  if (auth) return onAuthStateChanged(auth, callback);
  void Promise.resolve().then(() => callback(null));
  return () => undefined;
}

export async function signUp(input: { name: string; email: string; phone: string; password: string }) {
  const { auth: currentAuth, db: currentDb } = requireFirebase();
  const credential = await createUserWithEmailAndPassword(currentAuth, input.email.trim(), input.password);
  try {
    await updateProfile(credential.user, { displayName: input.name.trim() });
    await setDoc(doc(currentDb, 'users', credential.user.uid), {
      uid: credential.user.uid,
      name: input.name.trim(),
      email: credential.user.email,
      phone: input.phone.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    throw new Error('Your account was created, but its profile could not be saved. Sign in again and contact support to finish setup.');
  }
  return credential.user;
}

export async function signIn(email: string, password: string) {
  const { auth: currentAuth } = requireFirebase();
  return (await signInWithEmailAndPassword(currentAuth, email.trim(), password)).user;
}

export async function signOut() {
  const { auth: currentAuth } = requireFirebase();
  return firebaseSignOut(currentAuth);
}

export async function resetPassword(email: string) {
  const { auth: currentAuth } = requireFirebase();
  return sendPasswordResetEmail(currentAuth, email.trim());
}

export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === 'auth/email-already-in-use') return 'An account already uses this email address.';
  if (code === 'auth/invalid-email') return 'Enter a valid email address.';
  if (code === 'auth/weak-password') return 'Choose a stronger password with at least 6 characters.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'That email and password do not match an account.';
  if (code === 'auth/network-request-failed') return 'A network error occurred. Check your connection and try again.';
  if (code === 'auth/requires-recent-login') return 'Sign in again, then retry changing your email address.';
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
