import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette, type TrustedContact } from './state';
import { Badge, BrandHeader, Field, goBack, goTo, Heading, LinkButton, PrimaryButton, ScreenPage, Surface } from './ui';
import { UserAvatar } from './user-avatar';
import { removeContact, respondToContactInvitation, sendContactInvitation } from '@/services/contacts';
import { authErrorMessage } from '@/services/auth';
import * as Location from 'expo-location';
import { sendSos, acknowledgeSos, acknowledgeStandaloneSos, subscribeToSosAlert } from '@/services/safety';
import { getDrivingRoute, getPlace, type DrivingRoute, type MapDestination } from '@/services/maps';
import { JourneyMap } from '@/features/map/journey-map';

export function TrustedContactsScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { contacts, user, refreshContacts } = useSafeSphereDemo();
  return (
    <ScreenPage tabs activeTab="safety">
      <BrandHeader showProfileAction card />
      <Heading title="Trusted contacts" subtitle="People who can follow your journey and receive SOS alerts." />
      <Surface style={styles.privacyBanner}>
        <Text style={styles.bodyText}>Only people you approve can view a shared journey.</Text>
        {user ? <Text style={styles.bodyMuted}>Your SafeSphere ID (share this to connect): {user.uid}</Text> : null}
      </Surface>
      {contacts.map((contact) => (
        <View key={contact.email || contact.name} style={styles.contactRow}>
          <UserAvatar name={contact.name} photoUri={contact.photoUri} size={40} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{contact.name}</Text>
            <Text style={styles.bodyMuted}>{contact.relationship} · {contact.phone}</Text>
          </View>
          <Badge label={contact.status === 'accepted' && contact.contactUid ? 'ACCEPTED' : 'PENDING'} />
          <Pressable accessibilityRole="button" onPress={() => Alert.alert('Remove contact?', 'This removes the contact from your safety circle.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: async () => {
              if (!user || !contact.id) return;
              try { await removeContact(user.uid, contact.id); await refreshContacts(); }
              catch (error) { Alert.alert('Could not remove contact', authErrorMessage(error)); }
            } },
          ])}>
            <Text style={styles.removeContact}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <PrimaryButton label="＋  Add trusted contact" onPress={() => goTo('add-contact')} />
      <Text style={styles.privacyNote}>You can remove access at any time.</Text>
    </ScreenPage>
  );
}

export function AddContactScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { setPendingContact, user, profile, refreshContacts } = useSafeSphereDemo();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [contactUid, setContactUid] = useState('');
  const submit = async () => {
    if (!name.trim() || !contactUid.trim()) {
      Alert.alert('SafeSphere ID required', 'Ask your trusted contact to share their SafeSphere ID from the Trusted contacts screen.');
      return;
    }
    const contact: TrustedContact = { name: name.trim(), relationship: 'Trusted contact', phone: phone.trim(), email: email.trim(), contactUid: contactUid.trim() };
    if (!user) { Alert.alert('Sign in required', 'Sign in before saving trusted contacts.'); return; }
    try {
      await sendContactInvitation(user.uid, contactUid.trim(), profile.name || user.displayName || 'SafeSphere user', user.email ?? '', contact);
      await refreshContacts();
    }
    catch (error) { Alert.alert('Could not save contact', authErrorMessage(error)); return; }
    setPendingContact(contact);
    goTo('invitation');
  };

  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Add trusted contact" subtitle="Invite someone you trust to follow your journeys." back />
      <View style={styles.addForm}>
        <Field label="Full name" placeholder="Full name" value={name} onChangeText={setName} />
        <Field label="Their SafeSphere ID" placeholder="Paste their account ID" value={contactUid} onChangeText={setContactUid} />
        <Field label="Phone number" placeholder="+92 3XX XXXXXXX" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Field label="Email (optional)" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <PrimaryButton label="Send invitation" onPress={submit} />
        <Text style={styles.privacyNote}>They must accept before they can view your journey. Both people need an account.</Text>
      </View>
    </ScreenPage>
  );
}

export function InvitationScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const params = useLocalSearchParams<{ invitationId?: string }>();
  const invitationId = Array.isArray(params.invitationId) ? params.invitationId[0] : params.invitationId;
  const { pendingContact, setPendingContact, incomingInvitations, acceptInvitation, declineInvitation, refreshContacts, user } = useSafeSphereDemo();
  const invitation = incomingInvitations.find((item) => item.id === invitationId);

  if (invitationId) {
    if (!invitation) {
      return (
        <ScreenPage>
          <BrandHeader back onBack={() => goTo('trusted-dashboard', true)} />
          <Heading title="Invitation unavailable" subtitle="This invitation was already answered or is no longer available." />
          <PrimaryButton label="Go to shared with me" onPress={() => goTo('trusted-dashboard', true)} />
        </ScreenPage>
      );
    }

    return (
      <ScreenPage>
        <BrandHeader back onBack={() => goTo('trusted-dashboard', true)} />
        <Heading title="You're invited to a safety circle" subtitle={`${invitation.name} wants to share journeys and safety alerts with you.`} />
        <Surface style={styles.invitationCard}>
          <View style={styles.invitationIdentity}>
            <UserAvatar name={invitation.name} photoUri={invitation.photoUri} size={48} />
            <View style={styles.contactCopy}>
              <Text style={styles.cardTitle}>{invitation.name}</Text>
              <Text style={styles.bodyMuted}>{invitation.relationship} · {invitation.email}</Text>
            </View>
          </View>
        </Surface>
        <Text style={styles.invitationCopy}>Accepting lets you see journeys this person chooses to share. You can leave the safety circle later.</Text>
        <PrimaryButton
          label="Accept invitation"
          tone="teal"
          onPress={() => { if (!user) return; void respondToContactInvitation(invitation.id, user.uid, true).then(async () => { acceptInvitation(invitation.id); await refreshContacts(); goTo('trusted-dashboard', true); }).catch((error: unknown) => Alert.alert('Could not accept invitation', error instanceof Error ? error.message : 'Try again.')); }}
        />
        <View style={styles.buttonGap} />
        <PrimaryButton
          label="Decline"
          outline
          tone="red"
          onPress={() => { if (!user) return; void respondToContactInvitation(invitation.id, user.uid, false).then(() => { declineInvitation(invitation.id); goTo('trusted-dashboard', true); }).catch((error: unknown) => Alert.alert('Could not decline invitation', error instanceof Error ? error.message : 'Try again.')); }}
        />
      </ScreenPage>
    );
  }

  const name = pendingContact?.name || 'your contact';
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Invitation sent" subtitle={`Your invitation to ${name} is waiting for their response.`} />
      <Surface style={styles.invitationCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={name} photoUri={pendingContact?.photoUri} size={48} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{name}</Text>
            <Text style={styles.bodyMuted}>Trusted contact invitation</Text>
          </View>
        </View>
      </Surface>
        <Text style={styles.invitationCopy}>Ask them to open SafeSphere and accept your invitation. They’ll see it on the Shared with me screen.</Text>
      <PrimaryButton
        label="Back to trusted contacts"
        tone="teal"
        onPress={() => {
          setPendingContact(null);
          goTo('contacts', true);
        }}
      />
    </ScreenPage>
  );
}

export function LocationPermissionScreen({ returnTo = 'home' }: { returnTo?: string }) {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { setLocationAllowed, setOwnJourneyActive } = useSafeSphereDemo();
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Allow location access" />
      <Text style={styles.locationCopy}>SafeSphere uses your device location while this screen is open during an active journey. The latest fix is saved to your journey, and is visible only to accepted accounts you selected.</Text>
      <Surface style={styles.locationCard}>
        <Text style={styles.cardTitle}>While your journey is active</Text>
        <Text style={styles.bodyMuted}>Pending contacts cannot view a journey. You can stop foreground location sharing at any time.</Text>
      </Surface>
      <PrimaryButton
        label="Allow location access"
        onPress={async () => {
          try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (permission.status !== 'granted') {
              Alert.alert('Location permission needed', 'SafeSphere needs foreground location access while your active journey screen is open.', [
                { text: 'Not now', style: 'cancel' },
                { text: 'Open settings', onPress: () => { void Linking.openSettings(); } },
              ]);
              return;
            }
            if (!(await Location.hasServicesEnabledAsync())) {
              Alert.alert('Turn on device location', 'Enable Location Services on your device, then try again.');
              return;
            }
            setLocationAllowed(true);
            if (returnTo === 'active-journey') setOwnJourneyActive(true);
            goTo(returnTo, true);
          } catch {
            Alert.alert('Could not access location', 'Check your device location settings and try again.');
          }
        }}
      />
      <LinkButton label="Not now" onPress={() => goBack('home')} />
    </ScreenPage>
  );
}

export function SosConfirmScreen({ returnTo = 'home' }: { returnTo?: string }) {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { contacts, ownJourneyActive, activeJourneyId } = useSafeSphereDemo();
  const acceptedContacts = contacts.filter((contact) => contact.status === 'accepted' && contact.contactUid).slice(0, 5);
  const [sending, setSending] = useState(false);
  const destination = returnTo === 'active-journey' && ownJourneyActive ? 'active-journey' : 'home';
  const submitSos = async () => {
    if (sending) return;
    setSending(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Location permission is required to send your current location with SOS.');
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const result = await sendSos({ latitude: current.coords.latitude, longitude: current.coords.longitude, accuracy: current.coords.accuracy, timestamp: current.timestamp }, activeJourneyId);
      goTo(`sos-sent?returnTo=${destination}&recipientCount=${result.recipientCount}`, true);
    } catch (error) {
      Alert.alert('SOS was not sent', error instanceof Error ? error.message : 'Check your connection and try again.');
    } finally { setSending(false); }
  };
  return (
    <ScreenPage>
      <BrandHeader back />
      <View style={styles.sosHero}>
        <Image source={require('@/assets/sos-alert.svg')} style={styles.sosIcon} contentFit="contain" accessibilityLabel="Emergency alert" />
        <Text style={styles.sosTitle}>Do you need help?</Text>
        <Text style={styles.bodyMuted}>This shares your SOS and current location with up to five accepted contacts in SafeSphere.</Text>
      </View>
      <Surface style={styles.alertRecipients}>
        <Text style={styles.fieldLabel}>TRUSTED CONTACTS</Text>
        <Text style={styles.cardTitle}>{acceptedContacts.map((contact) => contact.name).join(', ') || 'No accepted contacts yet'}</Text>
        <Text style={styles.bodyMuted}>They will see the alert in SafeSphere while connected.</Text>
      </Surface>
      <PrimaryButton label={sending ? 'Sending SOS…' : 'Send SOS with my location'} tone="red" disabled={sending} onPress={() => { void submitSos(); }} />
      <View style={styles.buttonGap} />
      <PrimaryButton label="I'm safe – cancel" outline onPress={() => goTo(destination, true)} />
    </ScreenPage>
  );
}

export function SosSentScreen({ returnTo = 'home' }: { returnTo?: string }) {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { profile, ownJourneyActive } = useSafeSphereDemo();
  const params = useLocalSearchParams<{ recipientCount?: string }>();
  const recipientCount = Number(params.recipientCount ?? 0);
  const destination = returnTo === 'active-journey' && ownJourneyActive ? 'active-journey' : 'home';
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="SOS alert sent" subtitle={recipientCount ? `Your current location was shared with ${recipientCount} accepted trusted contact${recipientCount === 1 ? '' : 's'}. They can see it in SafeSphere while connected.` : 'Your SOS and current location were saved, but no accepted trusted contacts are available to share it with.'} />
      <Surface style={styles.sentCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={profile.name} photoUri={profile.photoUri} size={46} />
          <View style={styles.contactCopy}>
            <Text style={styles.sentTitle}>{recipientCount ? 'Trusted contacts updated' : 'SOS saved'}</Text>
            <Text style={styles.bodyMuted}>Your SOS and current location were saved securely.</Text>
          </View>
        </View>
      </Surface>
      <PrimaryButton label="Emergency services guidance" tone="red" onPress={() => Alert.alert('Emergency services', 'Use your local emergency number if you are in immediate danger.')} />
      <Text style={styles.privacyNote}>If you are in immediate danger, contact local emergency services.</Text>
      <View style={styles.buttonGap} />
      <PrimaryButton
        label={destination === 'active-journey' ? 'Return to active journey' : 'Back to Home'}
        outline
        onPress={() => goTo(destination, true)}
      />
    </ScreenPage>
  );
}

export function EmergencyAlertScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const params = useLocalSearchParams<{ journeyId?: string; alertId?: string }>();
  const { selectedSharedJourney, selectSharedJourney, contacts } = useSafeSphereDemo();
  const journeyId = typeof params.journeyId === 'string' ? params.journeyId : undefined;
  const alertId = typeof params.alertId === 'string' ? params.alertId : undefined;
  const [standaloneAlert, setStandaloneAlert] = useState<{ ownerUid: string; ownerName: string; location: { latitude: number; longitude: number; accuracy: number | null; timestamp: number } } | null>(null);
  useEffect(() => { if (journeyId) selectSharedJourney(journeyId); }, [journeyId, selectSharedJourney]);
  useEffect(() => { if (alertId) return subscribeToSosAlert(alertId, setStandaloneAlert); }, [alertId]);
  const journey = alertId ? null : selectedSharedJourney;
  const alertName = journey?.traveller ?? standaloneAlert?.ownerName ?? 'A trusted contact';
  const alertLocation = journey?.latestLocation ?? standaloneAlert?.location;
  const phone = contacts.find((contact) => contact.contactUid === (journey?.ownerUid ?? standaloneAlert?.ownerUid))?.phone;
  const callTraveller = () => phone ? void Linking.openURL(`tel:${encodeURIComponent(phone)}`) : Alert.alert('Phone unavailable', 'This contact has not added a phone number.');
  return (
    <ScreenPage backgroundColor={activePalette.red} scrollBackgroundColor={activePalette.background} statusBarStyle="light" contentStyle={styles.alertPage}>
      <View style={styles.redAlertHeader}>
        <Text style={styles.alertEyebrow}>EMERGENCY ALERT</Text>
        <Text style={styles.alertTitle}>{alertName} needs help.</Text>
        <Text style={styles.alertSubtitle}>An SOS alert was received by your safety circle.</Text>
      </View>
      <Surface style={styles.alertInfoCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={alertName} photoUri={journey?.travellerPhotoUri} size={48} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{alertName}</Text>
            <Text style={styles.bodyMuted}>SafeSphere safety alert</Text>
          </View>
        </View>
        <Text style={styles.redNote}>Last known location</Text>
        <Text style={styles.bodyMuted}>{alertLocation ? `${alertLocation.latitude.toFixed(5)}, ${alertLocation.longitude.toFixed(5)} · ±${Math.round(alertLocation.accuracy ?? 0)} m` : `Near ${journey?.origin ?? 'last reported location'}`}</Text>
      </Surface>
      {standaloneAlert ? <JourneyMap destination={{ name: 'Last known location', address: alertName, latitude: standaloneAlert.location.latitude, longitude: standaloneAlert.location.longitude }} /> : null}
      {journey ? <PrimaryButton label="View live location" onPress={() => goTo('live-monitoring')} /> : null}
      {journey ? <View style={styles.buttonGap} /> : null}
      <PrimaryButton
        label={`Call ${alertName}`}
        tone="teal"
        onPress={callTraveller}
      />
      <LinkButton
        label="Acknowledge alert"
        onPress={() => {
          const acknowledge = journey ? acknowledgeSos(journey.id) : alertId ? acknowledgeStandaloneSos(alertId) : Promise.resolve({ acknowledged: true });
          void acknowledge.then(() => goTo('trusted-dashboard', true)).catch((error: unknown) => Alert.alert('Could not acknowledge alert', error instanceof Error ? error.message : 'Try again.'));
        }}
      />
    </ScreenPage>
  );
}

export function TrustedDashboardScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { incomingInvitations, sharedContacts, sharedJourneys, incomingJourneyAlerts, incomingSosAlerts, alertPreferences, selectSharedJourney } = useSafeSphereDemo();
  const params = useLocalSearchParams<{ journeyId?: string }>();
  const requestedJourneyId = typeof params.journeyId === 'string' ? params.journeyId : undefined;
  useEffect(() => {
    if (!requestedJourneyId || !sharedJourneys.some((journey) => journey.id === requestedJourneyId)) return;
    selectSharedJourney(requestedJourneyId);
    goTo('live-monitoring', true);
  }, [requestedJourneyId, sharedJourneys, selectSharedJourney]);
  return (
    <ScreenPage tabs activeTab="home">
      <BrandHeader showProfileAction card />
      <Heading title="Shared with me" subtitle="You can travel and keep an eye on journeys others share with you." />
      <LinkButton label="Go to my journeys" onPress={() => goTo('home', true)} />

      <Text style={styles.sectionLabel}>INVITATIONS</Text>
      {incomingInvitations.length ? incomingInvitations.map((invitation) => (
        <Pressable
          key={invitation.id}
          onPress={() => goTo(`invitation?invitationId=${encodeURIComponent(invitation.id)}`)}
          style={({ pressed }) => [pressed && styles.pressed]}>
          <Surface style={styles.invitationRow}>
            <UserAvatar name={invitation.name} photoUri={invitation.photoUri} size={40} />
            <View style={styles.contactCopy}>
              <Text style={styles.cardTitle}>{invitation.name} invited you</Text>
              <Text style={styles.bodyMuted}>{invitation.relationship} · Review before sharing begins</Text>
            </View>
            <Badge label="REVIEW" />
          </Surface>
        </Pressable>
      )) : (
        <Text style={styles.bodyMuted}>No invitations waiting for your response.</Text>
      )}

      <Text style={styles.sectionLabel}>SAFETY ALERTS</Text>
      {alertPreferences.sosAlerts ? incomingSosAlerts.map((alert) => (
        <Pressable key={alert.id} onPress={() => goTo(`emergency-alert?alertId=${encodeURIComponent(alert.id)}`)}>
          <Surface style={styles.invitationRow}>
            <View style={styles.contactCopy}>
              <Badge label="SOS ALERT" tone="red" />
              <Text style={styles.cardTitle}>{alert.ownerName} sent an SOS</Text>
              <Text style={styles.bodyMuted}>Tap to view their latest reported location.</Text>
            </View>
          </Surface>
        </Pressable>
      )) : null}
      {alertPreferences.journeyUpdates ? incomingJourneyAlerts.slice(0, 5).map((alert) => (
        <Surface key={alert.id} style={styles.invitationRow}>
          <View style={styles.contactCopy}>
            <Badge label={alert.kind === 'arrived' ? 'ARRIVAL' : 'ROUTE DEVIATION'} tone={alert.kind === 'arrived' ? 'teal' : 'red'} />
            <Text style={styles.cardTitle}>{alert.ownerName} {alert.kind === 'arrived' ? 'arrived safely' : 'left the planned route'}</Text>
            <Text style={styles.bodyMuted}>{alert.createdAt ? new Date(alert.createdAt).toLocaleString() : 'Just now'}</Text>
          </View>
        </Surface>
      )) : null}
      {(!alertPreferences.sosAlerts || !incomingSosAlerts.length) && (!alertPreferences.journeyUpdates || !incomingJourneyAlerts.length) ? <Text style={styles.bodyMuted}>No new safety alerts.</Text> : null}

      <Text style={styles.sectionLabel}>LIVE JOURNEYS</Text>
      {sharedJourneys.length ? sharedJourneys.map((journey) => (
        <View key={journey.id} style={styles.sharedJourneyBlock}>
          <Pressable
            onPress={() => {
              selectSharedJourney(journey.id);
              goTo('live-monitoring');
            }}>
            <Surface style={styles.travellerCard}>
              <View style={styles.sharedJourneyIdentity}>
                <UserAvatar name={journey.traveller} photoUri={journey.travellerPhotoUri} size={42} />
                <View style={styles.sharedJourneyCopy}>
                  <Badge label={journey.sosActive ? 'SOS ALERT' : journey.status === 'active' ? 'LIVE SHARING' : 'COMPLETED'} tone={journey.sosActive ? 'red' : 'teal'} />
                  <Text style={styles.travellerTitle}>{journey.traveller}</Text>
                </View>
              </View>
              <Text style={[styles.bodyMuted, { color: activePalette.onNavy }]}>{journey.origin} → {journey.destination}</Text>
              <Text style={[styles.bodyMuted, { color: activePalette.onNavy }]}>{journey.status === 'active' ? `ETA ${journey.eta} · ${journey.remaining} left` : 'Journey completed'}</Text>
            </Surface>
          </Pressable>
          {journey.sosActive ? (
            <PrimaryButton
              label={`Open ${journey.traveller}'s SOS alert`}
              tone="red"
              onPress={() => {
                selectSharedJourney(journey.id);
                goTo('emergency-alert');
              }}
            />
          ) : journey.status === 'active' ? (
            <LinkButton
              label={journey.deviationAt ? 'Open route deviation update' : 'Journey is being shared'}
              onPress={() => { selectSharedJourney(journey.id); goTo(journey.sosActive ? 'emergency-alert' : 'live-monitoring'); }}
            />
          ) : null}
        </View>
      )) : (
        <Surface style={styles.emptyState}>
          <Text style={styles.cardTitle}>No shared journeys yet</Text>
          <Text style={styles.bodyMuted}>When someone shares a journey with you, it will appear here.</Text>
        </Surface>
      )}

      <Text style={styles.sectionLabel}>PEOPLE WHO SHARE WITH YOU</Text>
      {sharedContacts.length ? sharedContacts.map((contact) => (
        <Surface key={contact.id} style={styles.connectionCard}>
          <UserAvatar name={contact.name} photoUri={contact.photoUri} size={40} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{contact.name}</Text>
            <Text style={styles.bodyMuted}>{contact.relationship} · You can view journeys they choose to share</Text>
          </View>
        </Surface>
      )) : (
        <Text style={styles.bodyMuted}>Accept an invitation to see who has added you to their safety circle.</Text>
      )}
      <Surface style={styles.stayConnected}>
        <Text style={styles.cardTitle}>Your two-way safety circle</Text>
        <Text style={styles.bodyMuted}>Your trusted contacts are separate from people who share their journeys with you. You can be in either or both groups.</Text>
      </Surface>
    </ScreenPage>
  );
}

export function LiveMonitoringScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { selectedSharedJourney, contacts } = useSafeSphereDemo();
  const journey = selectedSharedJourney;
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [resolved, setResolved] = useState<{ journeyId: string; destination: MapDestination } | null>(null);
  const lastRouteAt = useRef(0);
  const sharedJourneyId = journey?.id;
  const destinationPlaceId = journey?.destinationPlaceId;
  const fallbackDestination = journey?.destination;
  const fallbackLatitude = journey?.destinationLocation?.latitude;
  const fallbackLongitude = journey?.destinationLocation?.longitude;
  useEffect(() => {
    if (!sharedJourneyId) return;
    let active = true;
    void (async () => {
      try {
        const destination = destinationPlaceId
          ? await getPlace(destinationPlaceId)
          : fallbackLatitude !== undefined && fallbackLongitude !== undefined
            ? { name: fallbackDestination ?? 'Destination', address: '', latitude: fallbackLatitude, longitude: fallbackLongitude }
            : null;
        if (active && destination) { setResolved({ journeyId: sharedJourneyId, destination }); lastRouteAt.current = 0; }
      } catch { if (active) setResolved(null); }
    })();
    return () => { active = false; };
  }, [sharedJourneyId, destinationPlaceId, fallbackLatitude, fallbackLongitude, fallbackDestination]);
  const destination = resolved && resolved.journeyId === journey?.id ? resolved.destination : null;
  useEffect(() => {
    if (!journey?.latestLocation || !destination || Date.now() - lastRouteAt.current < 45_000) return;
    lastRouteAt.current = Date.now();
    void getDrivingRoute(journey.latestLocation, destination).then(setRoute).catch(() => setRoute(null));
  }, [journey, destination]);
  const callerPhone = contacts.find((contact) => contact.contactUid === journey?.ownerUid)?.phone;
  const callTraveller = () => callerPhone ? void Linking.openURL(`tel:${encodeURIComponent(callerPhone)}`) : Alert.alert('Phone unavailable', 'This contact has not added a phone number.');
  const mapDestination = destination;
  return (
    <ScreenPage contentStyle={styles.monitorPage}>
      <View style={styles.monitorMap}>
        {mapDestination ? <JourneyMap destination={mapDestination} fix={journey?.latestLocation ?? null} route={route} mode="active" /> : null}
        <BrandHeader back />
        <Badge label={journey?.sosActive ? 'SOS ALERT' : 'LIVE'} tone={journey?.sosActive ? 'red' : 'teal'} />
        <Text style={styles.monitorMapTitle}>{journey ? `${journey.traveller}'s live journey` : 'Shared journey'}</Text>
      </View>
      <View style={styles.monitorPanel}>
        <View style={styles.monitorIdentity}>
          <UserAvatar name={journey?.traveller ?? 'Shared journey'} photoUri={journey?.travellerPhotoUri} size={46} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{journey?.traveller ?? 'Shared journey'}</Text>
            <Text style={styles.bodyMuted}>Sharing a journey with you</Text>
          </View>
        </View>
        <Text style={styles.cardTitle}>{journey?.destination ?? 'Destination unavailable'}</Text>
        <Text style={styles.bodyMuted}>From {journey?.origin ?? 'last shared location'}</Text>
        <Text style={styles.eta}>{route ? `${Math.max(1, Math.round(route.durationSeconds / 60))} min` : 'Calculating route…'}</Text>
        <Text style={styles.bodyMuted}>{route ? `${(route.distanceMeters / 1000).toFixed(1)} km remaining · OpenStreetMap estimate` : 'Waiting for latest location and route estimate'}</Text>
        {journey?.latestLocation ? <Badge label={`GPS updated ${new Date(journey.latestLocation.timestamp).toLocaleTimeString()}`} tone="gray" /> : null}
        <View style={styles.monitorActions}>
          <PrimaryButton
            label={`Call ${journey?.traveller ?? 'traveller'}`}
            outline
            onPress={callTraveller}
          />
          <PrimaryButton
            label={journey?.sosActive ? 'View SOS alert' : 'Back to shared journeys'}
            tone="red"
            onPress={() => {
              if (!journey) return;
              goTo(journey.sosActive ? 'emergency-alert' : 'trusted-dashboard');
            }}
          />
        </View>
      </View>
    </ScreenPage>
  );
}

export function RouteDeviationScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { setOwnJourneyActive, setArrived } = useSafeSphereDemo();
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Route change detected" subtitle="You appear to be away from the planned route. If this is intentional, you can continue." />
      <Surface style={styles.deviationCard}>
        <Text style={styles.deviationTitle}>Check your route</Text>
        <Text style={styles.bodyMuted}>Your trusted contacts may receive a route deviation alert.</Text>
      </Surface>
      <PrimaryButton label="Continue journey" tone="teal" onPress={() => goTo('active-journey', true)} />
      <View style={styles.buttonGap} />
      <PrimaryButton
        label="End journey"
        outline
        tone="red"
        onPress={() => {
          setOwnJourneyActive(false);
          setArrived(false);
          goTo('journey-complete', true);
        }}
      />
    </ScreenPage>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
  bodyText: { color: palette.text, fontSize: 12, lineHeight: 18 },
  bodyMuted: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  pressed: { opacity: 0.82 },
  sectionLabel: { marginTop: 22, marginBottom: 10, color: palette.text, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  cardTitle: { color: palette.text, fontSize: 13, fontWeight: '700' },
  fieldLabel: { color: palette.text, fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  privacyBanner: { marginTop: 22, marginBottom: 14, backgroundColor: palette.paleBlue, borderColor: palette.paleBlue },
  contactRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.white },
  removeContact: { color: palette.red, fontSize: 10, fontWeight: '700', paddingHorizontal: 4 },
  initialAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.paleTeal },
  invitationIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sharedJourneyIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sharedJourneyCopy: { flex: 1, gap: 5 },
  monitorIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  travellerAvatar: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  initialText: { color: palette.teal, fontSize: 12, fontWeight: '700' },
  contactCopy: { flex: 1, gap: 3 },
  privacyNote: { marginTop: 18, color: palette.muted, fontSize: 10, textAlign: 'center', lineHeight: 15 },
  addForm: { marginTop: 28, gap: 18 },
  invitationCard: { marginTop: 36, minHeight: 120, justifyContent: 'center', gap: 8 },
  invitationCopy: { marginTop: 28, marginBottom: 38, color: palette.muted, fontSize: 12, lineHeight: 19 },
  buttonGap: { height: 12 },
  locationCopy: { marginTop: 24, color: palette.muted, fontSize: 14, lineHeight: 22 },
  locationCard: { marginTop: 34, marginBottom: 58, backgroundColor: palette.paleTeal, borderColor: palette.paleTeal, gap: 8 },
  sosHero: { alignItems: 'center', marginTop: 32, marginBottom: 24 },
  sosIcon: { width: 76, height: 76, marginBottom: 16 },
  sosTitle: { marginBottom: 8, color: palette.heading, fontSize: 24, fontWeight: '700' },
  alertRecipients: { marginBottom: 16, gap: 8 },
  sentCard: { marginTop: 36, marginBottom: 50, backgroundColor: palette.paleTeal, borderColor: palette.paleTeal, gap: 8 },
  sentTitle: { color: palette.teal, fontSize: 15, fontWeight: '700' },
  alertPage: { paddingTop: 0 },
  redAlertHeader: { height: 150, marginHorizontal: -22, marginTop: -24, marginBottom: 16, paddingHorizontal: 22, paddingTop: 34, backgroundColor: palette.red },
  alertEyebrow: { color: '#FFFFFF', fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  alertTitle: { marginTop: 10, color: '#FFFFFF', fontSize: 24, fontWeight: '700' },
  alertSubtitle: { marginTop: 5, color: '#FFE5E6', fontSize: 12 },
  alertInfoCard: { marginTop: 0, marginBottom: 20, gap: 8 },
  redNote: { color: palette.red, fontSize: 11, marginTop: 4 },
  travellerCard: { marginTop: 22, minHeight: 108, backgroundColor: palette.navy, borderColor: palette.navy, gap: 7 },
  travellerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  connectionCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  invitationRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sharedJourneyBlock: { gap: 2, marginBottom: 10 },
  emptyState: { gap: 7 },
  stayConnected: { marginTop: 14, backgroundColor: palette.paleBlue, borderColor: palette.paleBlue, gap: 5 },
  monitorPage: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  monitorMap: { height: 518, paddingHorizontal: 22, paddingTop: 12, backgroundColor: palette.map },
  monitorRoute: { position: 'absolute', top: 10, left: 0, right: 0, borderRadius: 0 },
  monitorMapTitle: { marginTop: 10, color: palette.heading, fontSize: 14, fontWeight: '700' },
  monitorPanel: { marginTop: -12, padding: 20, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: palette.white },
  eta: { marginTop: 16, color: palette.heading, fontSize: 24, fontWeight: '700' },
  progressTrack: { height: 4, marginVertical: 12, borderRadius: 3, backgroundColor: palette.border },
  progressFill: { width: '58%', height: 4, borderRadius: 3, backgroundColor: palette.teal },
  monitorActions: { gap: 10, marginTop: 18 },
  deviationCard: { marginTop: 34, marginBottom: 48, padding: 20, backgroundColor: palette.paleRed, borderColor: palette.paleRed, gap: 8 },
  deviationTitle: { color: palette.red, fontSize: 14, fontWeight: '700' },
});
}
