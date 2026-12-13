# SafeSphere: no-billing setup

SafeSphere uses Firebase Spark for Authentication and Firestore, OpenStreetMap with MapLibre for maps, Photon for place search, and OSRM for road routes. This configuration uses no Firebase Functions, Google Maps keys, FCM service account, or billing account.

## 1. Firebase Console setup

1. Keep the Firebase project on the **Spark** plan.
2. In **Authentication > Sign-in method**, enable **Email/Password**.
3. Create the default **Cloud Firestore** database if it does not exist. Rules and indexes are stored in `firestore.rules` and `firestore.indexes.json`.
4. In **Project settings > General**, register a Firebase **Web app** if needed. Put its client config in the root `.env.local`, following `.env.example`. Never put a service-account file or private key in the app.
5. For an EAS cloud build, add the six `EXPO_PUBLIC_FIREBASE_*` variables from `.env.example` in **expo.dev > your SafeSphere project > Project settings > Environment variables**. Select the **development** environment and use **Plain text** visibility. `.env.local` remains on your computer and is not automatically uploaded to EAS. These Firebase web app settings are client configuration, not admin credentials. Copy their values from Firebase **Project settings > General > Your apps > SDK setup and configuration**.

The selected Firebase project is `safesphere-76bfc` in `.firebaserc`. If your Console has a different project ID, update the project selection before deploying.

## 2. Deploy Firestore rules

Run this in PowerShell from the project folder whenever `firestore.rules` or `firestore.indexes.json` changes:

```powershell
npx.cmd firebase-tools deploy --only firestore:rules,firestore:indexes --project safesphere-76bfc
```

Do not deploy Cloud Functions. This Spark implementation uses authenticated client access protected by Firestore rules.

## 3. Add trusted contacts

Each person must register and sign in. On **Trusted contacts**, share the displayed **SafeSphere ID** with the other person. Add them using that ID; they must accept the invitation in their own account before either person can share a journey with them. A journey can be shared with up to five accepted contacts.

## 4. Build and run on Android

MapLibre is a native module, so Expo Go cannot run this app. Build and install a new development APK; an old APK will not contain MapLibre.

```powershell
npm.cmd install
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest build --profile development --platform android
```

Install the APK from the EAS build page. Then, from this project folder, start Metro:

```powershell
npx.cmd expo start --dev-client
```

Open SafeSphere on the phone, connect it to Metro, register or sign in, and allow foreground and background location. Start a route. For contact sharing, install the same APK for a second user, accept the invitation, and open **Shared with me** on that device.

## What works without a server

- Email/password sign-up, sign-in, and profile data in Firebase.
- OpenStreetMap map display, Photon place search, and OSRM road routes, distance, and ETA.
- Real-time Firestore location sharing, including background location while the OS permits the task.
- Route-deviation and arrival checks in the foreground and background.
- UID-based invitations, mutual acceptance, revocation, standalone and journey SOS records, in-app alert feed, and personal journey history.

Alerts appear inside SafeSphere while the recipient is connected. Automatic notifications to a phone when SafeSphere is closed require a trusted message-sending server; this no-billing version has no remote push service. SOS does not contact emergency services.

Photon, OSRM's public demo service, and OpenStreetMap's public tile service are community services with fair-use limits and no uptime guarantee. SafeSphere debounces searches, limits route requests, and displays OpenStreetMap attribution. For a larger production audience, use a service you operate or a provider whose free plan and usage terms fit the deployment. See [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/), [Photon project](https://github.com/komoot/photon), and [OSRM demo usage](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server).

Firestore's free quota is limited; keep location sharing for active trips and monitor usage in Firebase Console. See [Firebase pricing](https://firebase.google.com/pricing).
