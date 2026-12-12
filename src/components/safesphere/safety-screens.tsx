import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette, type TrustedContact } from './state';
import { Badge, BrandHeader, Field, goBack, goTo, Heading, LinkButton, PrimaryButton, RouteArtwork, ScreenPage, Surface } from './ui';
import { UserAvatar } from './user-avatar';

export function TrustedContactsScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { contacts } = useSafeSphereDemo();
  return (
    <ScreenPage tabs activeTab="safety">
      <BrandHeader showProfileAction card />
      <Heading title="Trusted contacts" subtitle="Manage people you'd like to add to your safety circle." />
      <Surface style={styles.privacyBanner}>
        <Text style={styles.bodyText}>Pending contacts cannot view shared journeys. Saving a contact does not send an invitation.</Text>
      </Surface>
      {contacts.map((contact) => (
        <View key={contact.email || contact.name} style={styles.contactRow}>
          <UserAvatar name={contact.name} photoUri={contact.photoUri} size={40} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{contact.name}</Text>
            <Text style={styles.bodyMuted}>{contact.relationship} · {contact.phone}</Text>
          </View>
          <Badge label={contact.status === 'accepted' ? 'ACCEPTED' : 'PENDING'} tone={contact.status === 'accepted' ? 'teal' : 'gray'} />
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
  const { addContact, setPendingContact } = useSafeSphereDemo();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim() || (!phone.trim() && !email.trim())) {
      Alert.alert('Add contact details', 'Enter a name and either a phone number or email address.');
      return;
    }
    const contact: TrustedContact = {
      name: name.trim(),
      relationship: 'Trusted contact',
      phone: phone.trim(),
      email: email.trim(),
      status: 'pending',
    };
    setBusy(true);
    try {
      await addContact(contact);
      setPendingContact(contact);
      goTo('invitation');
    } catch (error) {
      Alert.alert('Could not save contact', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Add trusted contact" subtitle="Save details for someone you'd like to invite later." back />
      <View style={styles.addForm}>
        <Field label="Full name" placeholder="Full name" value={name} onChangeText={setName} />
        <Field label="Phone number" placeholder="+92 3XX XXXXXXX" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Field label="Email address" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <PrimaryButton label={busy ? 'Saving…' : 'Save contact'} disabled={busy} onPress={submit} />
        <Text style={styles.privacyNote}>Saving these details does not send an email or SMS invitation or grant journey access.</Text>
      </View>
    </ScreenPage>
  );
}

export function InvitationScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const params = useLocalSearchParams<{ invitationId?: string }>();
  const invitationId = Array.isArray(params.invitationId) ? params.invitationId[0] : params.invitationId;
  const { pendingContact, setPendingContact, incomingInvitations, acceptInvitation, declineInvitation } = useSafeSphereDemo();
  const invitation = incomingInvitations.find((item) => item.id === invitationId);

  if (invitationId) {
    if (!invitation) {
      return (
        <ScreenPage>
          <BrandHeader back onBack={() => goTo('trusted-dashboard', true)} />
          <Heading title="Invitation unavailable" subtitle="This app does not send or receive real invitations." />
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
          onPress={() => {
            acceptInvitation(invitation.id);
            goTo('trusted-dashboard', true);
          }}
        />
        <View style={styles.buttonGap} />
        <PrimaryButton
          label="Decline"
          outline
          tone="red"
          onPress={() => {
            declineInvitation(invitation.id);
            goTo('trusted-dashboard', true);
          }}
        />
      </ScreenPage>
    );
  }

  const name = pendingContact?.name || 'your contact';
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Contact saved" subtitle={`${name} is saved as a pending contact.`} />
      <Surface style={styles.invitationCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={name} photoUri={pendingContact?.photoUri} size={48} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{name}</Text>
            <Text style={styles.bodyMuted}>Trusted contact invitation</Text>
          </View>
        </View>
      </Surface>
      <Text style={styles.invitationCopy}>No real email or SMS invitation was sent. This contact remains pending and cannot view your journeys.</Text>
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
  const { setLocationAllowed, pendingJourney, setPendingJourney, startJourney } = useSafeSphereDemo();
  const [allowing, setAllowing] = useState(false);
  const allowLocation = async () => {
    if (allowing) return;
    setAllowing(true);
    try {
      if (returnTo === 'active-journey') {
        if (!pendingJourney) throw new Error('Plan a journey before starting location sharing.');
        await startJourney(pendingJourney);
        setPendingJourney(null);
      }
      setLocationAllowed(true);
      Alert.alert(
        'Demo location permission',
        'Location permission is simulated in this screen demo.',
        [{ text: 'Continue', onPress: () => goTo(returnTo, true) }]
      );
    } catch (error) {
      Alert.alert(
        'Unable to start journey',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setAllowing(false);
    }
  };
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Allow location access" />
      <Text style={styles.locationCopy}>SafeSphere uses your location during an active journey so trusted contacts can follow your route and receive your latest available location in an emergency.</Text>
      <Surface style={styles.locationCard}>
        <Text style={styles.cardTitle}>While your journey is active</Text>
        <Text style={styles.bodyMuted}>Your location is shared only with contacts you approve. You can stop sharing at any time.</Text>
      </Surface>
      <PrimaryButton
        label={allowing ? 'Starting journey…' : 'Allow location access'}
        onPress={() => { void allowLocation(); }}
        disabled={allowing}
      />
      <LinkButton
        label="Not now"
        onPress={() => {
          if (returnTo === 'active-journey') setPendingJourney(null);
          goBack('home');
        }}
      />
    </ScreenPage>
  );
}

export function SosConfirmScreen({ returnTo = 'home' }: { returnTo?: string }) {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { contacts, ownJourneyActive } = useSafeSphereDemo();
  const destination = returnTo === 'active-journey' && ownJourneyActive ? 'active-journey' : 'home';
  return (
    <ScreenPage>
      <BrandHeader back />
      <View style={styles.sosHero}>
        <Image source={require('@/assets/sos-alert.svg')} style={styles.sosIcon} contentFit="contain" accessibilityLabel="Emergency alert" />
        <Text style={styles.sosTitle}>Do you need help?</Text>
        <Text style={styles.bodyMuted}>This prototype will only show a demo alert. It will not contact anyone or share your location.</Text>
      </View>
      <Surface style={styles.alertRecipients}>
        <Text style={styles.fieldLabel}>DEMO RECIPIENTS</Text>
        <Text style={styles.cardTitle}>{contacts.map((contact) => contact.name).join(', ')}</Text>
        <Text style={styles.bodyMuted}>Location details are simulated in this demo.</Text>
      </Surface>
      <PrimaryButton label="Preview SOS alert" tone="red" onPress={() => goTo(`sos-sent?returnTo=${destination}`, true)} />
      <View style={styles.buttonGap} />
      <PrimaryButton label="I'm safe – cancel" outline onPress={() => goTo(destination, true)} />
    </ScreenPage>
  );
}

export function SosSentScreen({ returnTo = 'home' }: { returnTo?: string }) {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { profile, ownJourneyActive } = useSafeSphereDemo();
  const destination = returnTo === 'active-journey' && ownJourneyActive ? 'active-journey' : 'home';
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="SOS alert preview" subtitle="This is a demo only. Your trusted contacts have not been notified." />
      <Surface style={styles.sentCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={profile.name} photoUri={profile.photoUri} size={46} />
          <View style={styles.contactCopy}>
            <Text style={styles.sentTitle}>Demo alert prepared</Text>
            <Text style={styles.bodyMuted}>No message or live location was sent.</Text>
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
      <LinkButton label="Open trusted contact alert demo" onPress={() => goTo('emergency-alert')} />
    </ScreenPage>
  );
}

export function EmergencyAlertScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { selectedSharedJourney, setSharedJourneySos } = useSafeSphereDemo();
  const journey = selectedSharedJourney;
  return (
    <ScreenPage backgroundColor={activePalette.red} scrollBackgroundColor={activePalette.background} statusBarStyle="light" contentStyle={styles.alertPage}>
      <View style={styles.redAlertHeader}>
        <Text style={styles.alertEyebrow}>EMERGENCY ALERT</Text>
        <Text style={styles.alertTitle}>{journey ? `${journey.traveller} needs help.` : 'A trusted contact needs help.'}</Text>
        <Text style={styles.alertSubtitle}>An SOS alert was received by your safety circle.</Text>
      </View>
      <Surface style={styles.alertInfoCard}>
        <View style={styles.invitationIdentity}>
          <UserAvatar name={journey?.traveller ?? 'Trusted contact'} photoUri={journey?.travellerPhotoUri} size={48} />
          <View style={styles.contactCopy}>
            <Text style={styles.cardTitle}>{journey?.traveller ?? 'Trusted contact'}</Text>
            <Text style={styles.bodyMuted}>Received just now · Demo alert</Text>
          </View>
        </View>
        <Text style={styles.redNote}>Last known location</Text>
        <Text style={styles.bodyMuted}>Near {journey?.origin ?? 'the last reported location'}</Text>
      </Surface>
      <PrimaryButton label="View live location" onPress={() => goTo('live-monitoring')} />
      <View style={styles.buttonGap} />
      <PrimaryButton
        label={`Call ${journey?.traveller ?? 'traveller'}`}
        tone="teal"
        onPress={() => Alert.alert('Call traveller', 'Calling is not connected in this local demo.')}
      />
      <LinkButton
        label="Acknowledge alert"
        onPress={() => {
          if (journey) setSharedJourneySos(journey.id, false);
          goTo('trusted-dashboard', true);
        }}
      />
    </ScreenPage>
  );
}

export function TrustedDashboardScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { incomingInvitations, sharedContacts, sharedJourneys, selectSharedJourney, setSharedJourneySos } = useSafeSphereDemo();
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
              label={`Preview ${journey.traveller}'s SOS alert`}
              onPress={() => {
                selectSharedJourney(journey.id);
                setSharedJourneySos(journey.id, true);
                goTo('emergency-alert');
              }}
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
        <Text style={styles.bodyMuted}>Real invitations and account linking are not available in this app yet.</Text>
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
  const { selectedSharedJourney, setSharedJourneySos } = useSafeSphereDemo();
  const journey = selectedSharedJourney;
  return (
    <ScreenPage contentStyle={styles.monitorPage}>
      <View style={styles.monitorMap}>
        <BrandHeader back />
        <RouteArtwork style={styles.monitorRoute} variant="full" />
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
        <Text style={styles.eta}>{journey?.eta ?? '—'}</Text>
        <Text style={styles.bodyMuted}>{journey?.remaining ?? 'No live progress available'}</Text>
        <View style={styles.progressTrack}><View style={styles.progressFill} /></View>
        <Badge label="Demo location · Updated just now" tone="gray" />
        <View style={styles.monitorActions}>
          <PrimaryButton
            label={`Call ${journey?.traveller ?? 'traveller'}`}
            outline
            onPress={() => Alert.alert('Call traveller', 'Calling is not connected in this local demo.')}
          />
          <PrimaryButton
            label={journey?.sosActive ? 'View SOS alert' : 'Preview SOS alert'}
            tone="red"
            onPress={() => {
              if (!journey) return;
              setSharedJourneySos(journey.id, true);
              goTo('emergency-alert');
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
  const { finishOwnJourney } = useSafeSphereDemo();
  const [finishing, setFinishing] = useState(false);
  const endJourney = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      await finishOwnJourney(false);
      goTo('journey-complete', true);
    } catch (error) {
      Alert.alert(
        'Unable to update journey',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setFinishing(false);
    }
  };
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
        label={finishing ? 'Saving…' : 'End journey'}
        outline
        tone="red"
        onPress={() => { void endJourney(); }}
        disabled={finishing}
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
