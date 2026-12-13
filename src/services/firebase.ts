import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, initializeAuth, type Auth } from 'firebase/auth';
// Expo's React Native runtime exports this API even though Firebase's shared declarations omit it.
// @ts-expect-error Firebase RN runtime export documented by Expo.
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
export const app = firebaseConfigured ? (getApps().length ? getApp() : initializeApp(config)) : null;

let authInstance: Auth | null = null;
if (app) {
  try {
    if (Platform.OS === 'web') {
      authInstance = initializeAuth(app, { persistence: browserLocalPersistence });
    } else {
      authInstance = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    }
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/already-initialized') authInstance = getAuth(app);
    else throw error;
  }
}

export const auth = authInstance;
export const db = app ? getFirestore(app) : null;
export function requireFirebase() {
  if (!auth || !db) throw new Error('Firebase is not configured. Add the project values to .env.local and restart Expo.');
  return { auth, db };
}
