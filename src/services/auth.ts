import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';

import { auth, ensureFirebaseConfigured } from './firebase';

export function registerWithEmail(email: string, password: string) {
  ensureFirebaseConfigured();
  return createUserWithEmailAndPassword(auth, email.trim(), password);
}

export function signInWithEmail(email: string, password: string) {
  ensureFirebaseConfigured();
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function signOut() {
  ensureFirebaseConfigured();
  return firebaseSignOut(auth);
}

export function resetPassword(email: string) {
  ensureFirebaseConfigured();
  return sendPasswordResetEmail(auth, email.trim());
}

export function subscribeToAuthState(
  onChange: (user: User | null) => void,
  onError?: (error: Error) => void,
) {
  return onAuthStateChanged(auth, onChange, onError);
}

export function getFriendlyAuthError(error: unknown) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 6 characters.';
    case 'auth/email-already-in-use':
      return 'An account already uses this email. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password do not match an account.';
    case 'auth/too-many-requests':
      return 'There have been too many attempts. Please wait and try again.';
    case 'auth/network-request-failed':
      return 'A network error occurred. Check your connection and try again.';
    default:
      return error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.';
  }
}
