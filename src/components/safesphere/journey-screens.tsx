import { useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette } from './state';
import { Badge, BrandHeader, goTo, Heading, LinkButton, PrimaryButton, RouteArtwork, ScreenPage, Surface } from './ui';
import { UserAvatar } from './user-avatar';

export function TravellerDashboardScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { palette, ownJourneyActive, profile, incomingInvitations, sharedJourneys } = useSafeSphereDemo();
  const liveJourneyCount = sharedJourneys.filter((journey) => journey.status === 'active').length;
  const invitationCount = incomingInvitations.length;
  const sharedStatus = `${liveJourneyCount} live ${liveJourneyCount === 1 ? 'journey' : 'journeys'} · ${invitationCount} ${invitationCount === 1 ? 'invitation' : 'invitations'}`;
  const sharedBadge = invitationCount > 0 ? `${invitationCount} NEW` : liveJourneyCount > 0 ? `${liveJourneyCount} LIVE` : 'OPEN';
  return (
    <ScreenPage tabs activeTab="home">
      <BrandHeader showProfileAction card />
      <View style={styles.greetingRow}>
        <View>
          <Text style={styles.greeting}>Good evening,</Text>
          <Text style={styles.userName}>{profile.name.split(' ')[0] || 'Traveller'}</Text>
        </View>
        <Badge label={ownJourneyActive ? 'JOURNEY IN PROGRESS' : 'NO ACTIVE JOURNEY'} />
      </View>
      <Surface style={[styles.plannerCard, { backgroundColor: palette.navy, borderColor: palette.navy }]}>
        <Text style={[styles.sectionHeading, { color: '#FFFFFF' }]}>Where are you heading?</Text>
        <Text style={[styles.bodyMuted, { color: '#FFFFFF', opacity: 0.78 }]}>Plan a route and share it with your people.</Text>
        <Pressable onPress={() => goTo(ownJourneyActive ? 'active-journey' : 'destination')} style={[styles.planButton, { backgroundColor: palette.teal }]}>
          <Text style={[styles.planButtonText, { color: '#FFFFFF' }]}>{ownJourneyActive ? 'Continue journey' : 'Plan a journey'}</Text>
        </Pressable>
      </Surface>

      <Text style={styles.sectionLabel}>YOUR SAFETY TOOLS</Text>
      <View style={styles.quickRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trusted contacts"
          accessibilityHint="Manage the people in your safety circle."
          onPress={() => goTo('contacts')}
          style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'person.2.fill', android: 'group', web: 'group' }}
            size={28}
            tintColor={palette.teal}
            style={styles.quickSymbol}
            accessibilityLabel="People"
          />
          <Text style={styles.quickLabel}>Trusted contacts</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Emergency SOS"
          accessibilityHint="Open the emergency SOS confirmation."
          onPress={() => goTo('sos?returnTo=home')}
          style={({ pressed }) => [styles.quickTile, styles.sosTile, { backgroundColor: palette.paleRed, borderColor: palette.paleRed }, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
            size={28}
            tintColor={palette.red}
            style={styles.quickSymbol}
            accessibilityLabel="Emergency warning"
          />
          <Text style={[styles.quickLabel, { color: palette.red }]}>Emergency SOS</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>RECENT JOURNEY</Text>
      <Pressable onPress={() => goTo('history')}>
        <Surface style={styles.recentCard}>
          <View>
            <Text style={styles.cardTitle}>Home • Gulberg</Text>
            <Text style={styles.bodyMuted}>Yesterday · Arrived safely</Text>
          </View>
          <Badge label="COMPLETED" />
        </Surface>
      </Pressable>

      <Text style={styles.sectionLabel}>SHARED WITH ME</Text>
      <Pressable onPress={() => goTo('trusted-dashboard')}>
        <Surface style={styles.sharedWithMeCard}>
          <View style={styles.sharedCardCopy}>
            <Text style={styles.cardTitle}>People who shared with you</Text>
            <Text style={styles.bodyMuted}>{sharedStatus}</Text>
          </View>
          <Badge label={sharedBadge} />
        </Surface>
      </Pressable>
    </ScreenPage>
  );
}

export function DestinationScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, setDestination } = useSafeSphereDemo();
  const [query, setQuery] = useState('');
  const saved = [
    { icon: '⌂', name: 'Home', address: 'Gulberg III, Lahore' },
    { icon: '▣', name: 'University', address: 'Quaid-e-Azam Campus' },
  ];
  const recent = ['Packages Mall, Lahore', 'Liberty Market, Lahore', 'Model Town, Lahore'];
  const choose = (value: string) => {
    setDestination(value.replace(', Lahore', ''));
    goTo('route-preview');
  };
  const filtered = recent.filter((place) => place.toLowerCase().includes(query.toLowerCase()));

  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Where to?" subtitle="Choose a destination to preview your route." back />
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search destination or address"
          placeholderTextColor={activePalette.muted}
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={() => query.trim() && choose(query.trim())}
        />
      </View>
      <Text style={styles.sectionLabel}>SAVED PLACES</Text>
      {saved.map((place) => (
        <Pressable key={place.name} onPress={() => choose(place.name)} style={styles.placeRow}>
          <Text style={styles.placeIcon}>{place.icon}</Text>
          <View>
            <Text style={styles.cardTitle}>{place.name}</Text>
            <Text style={styles.bodyMuted}>{place.address}</Text>
          </View>
        </Pressable>
      ))}
      <Text style={styles.sectionLabel}>RECENT SEARCHES</Text>
      {filtered.map((place) => (
        <Pressable key={place} onPress={() => choose(place)} style={styles.recentSearch}>
          <Text style={styles.searchClock}>◷</Text>
          <Text style={styles.bodyText}>{place}</Text>
        </Pressable>
      ))}
      {query.length > 0 && filtered.length === 0 ? (
        <Pressable onPress={() => choose(query.trim())} style={styles.recentSearch}>
          <Text style={styles.searchClock}>⌕</Text>
          <Text style={styles.bodyText}>Use “{query.trim()}” as the destination</Text>
        </Pressable>
      ) : null}
      {destination ? <Text style={styles.currentDestination}>Last destination: {destination}</Text> : null}
    </ScreenPage>
  );
}

export function RoutePreviewScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, locationAllowed, setOwnJourneyActive, setArrived, contacts } = useSafeSphereDemo();
  const [shared, setShared] = useState(['Ammi', 'Abu']);
  const toggle = (name: string) => setShared((list) => list.includes(name) ? list.filter((item) => item !== name) : [...list, name]);
  const start = () => {
    if (!shared.length) {
      Alert.alert('Choose a trusted contact', 'Select at least one person to share this journey with.');
      return;
    }
    setArrived(false);
    if (locationAllowed) {
      setOwnJourneyActive(true);
      goTo('active-journey');
    } else {
      goTo('location-permission?returnTo=active-journey');
    }
  };

  return (
    <ScreenPage>
      <BrandHeader back />
      <Heading title="Your route is ready" subtitle="Review the journey before sharing it." />
      <RouteArtwork style={styles.previewMap} />
      <Surface style={styles.destinationCard}>
        <View style={styles.destinationCopy}>
          <Text style={styles.cardTitle}>{destination}</Text>
          <Text style={styles.bodyMuted}>{destination === 'Packages Mall' ? 'Walton Road, Lahore' : 'Lahore'}</Text>
          <Badge label="FASTEST ROUTE" />
        </View>
        <View style={styles.tripStats}>
          <Text style={styles.statValue}>24 min</Text>
          <Text style={styles.bodyMuted}>8.4 km</Text>
        </View>
      </Surface>
      <Text style={styles.sectionLabel}>SHARE JOURNEY WITH</Text>
      <View style={styles.contactChoices}>
        {contacts.map((contact) => {
          const selected = shared.includes(contact.name);
          return (
            <Pressable
              key={contact.email || contact.name}
              onPress={() => toggle(contact.name)}
              style={[styles.contactChip, selected && styles.contactChipSelected]}>
              <UserAvatar name={contact.name} photoUri={contact.photoUri} size={26} />
              <Text style={[styles.contactChipText, selected && styles.contactChipTextSelected]}>{contact.name} {selected ? '✓' : '+'}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.helperText}>Selected contacts can see your route and live progress.</Text>
      <PrimaryButton label="Start journey" tone="teal" onPress={start} />
    </ScreenPage>
  );
}

export function ActiveJourneyScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, setArrived, setOwnJourneyActive, profile } = useSafeSphereDemo();
  const finishJourney = (arrivedSafely: boolean) => {
    setArrived(arrivedSafely);
    setOwnJourneyActive(false);
    goTo('journey-complete');
  };
  const endJourney = () => {
    Alert.alert(
      'Stop sharing this journey?',
      'Your trusted contacts will no longer see your live location.',
      [
        { text: 'Keep sharing', style: 'cancel' },
        { text: 'Stop sharing', style: 'destructive', onPress: () => finishJourney(false) },
      ]
    );
  };
  return (
    <ScreenPage contentStyle={styles.activePage}>
      <View style={styles.activeMap}>
      <RouteArtwork style={styles.activeRoute} variant="full" />
        <View style={styles.liveCard}>
          <View style={styles.liveIdentity}>
            <UserAvatar name={profile.name} photoUri={profile.photoUri} size={38} />
            <View style={styles.liveIdentityCopy}>
              <Badge label="LIVE SHARING" />
              <Text style={styles.bodyText}>On your way to {destination}</Text>
            </View>
          </View>
        </View>
        <View style={styles.activeSosButton}>
          <PrimaryButton label="SOS" tone="red" onPress={() => goTo('sos?returnTo=active-journey')} />
        </View>
      </View>
      <View style={styles.journeyPanel}>
        <Text style={styles.sectionLabel}>ESTIMATED ARRIVAL</Text>
        <Text style={styles.eta}>7:42 PM</Text>
        <Text style={styles.bodyMuted}>6.2 km remaining · 18 min</Text>
        <View style={styles.progressTrack}><View style={styles.progressFill} /></View>
        <Badge label="Shared with 2 contacts" />
        <View style={styles.activeActions}>
          <PrimaryButton label="I've arrived" tone="teal" onPress={() => finishJourney(true)} />
          <PrimaryButton label="Stop sharing" outline onPress={endJourney} />
        </View>
        <LinkButton label="Simulate a route change" onPress={() => goTo('route-alert')} />
      </View>
    </ScreenPage>
  );
}

export function JourneyCompleteScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, arrived, profile } = useSafeSphereDemo();
  return (
    <ScreenPage>
      <BrandHeader />
      <View style={styles.successIcon}>
        <View style={[styles.successCircle, { backgroundColor: activePalette.paleTeal }]} />
        <SymbolView
          name={{ ios: 'shield.fill', android: 'shield', web: 'shield' }}
          size={40}
          tintColor={activePalette.teal}
          style={styles.successGlyph}
          accessibilityLabel="SafeSphere shield"
        />
      </View>
      <Heading
        title={arrived ? "You've arrived safely!" : 'Journey ended'}
        subtitle={arrived ? 'Your journey is complete and location sharing has stopped.' : 'You ended this journey and location sharing has stopped.'}
      />
      <Surface style={styles.completionCard}>
        <View style={styles.completionIdentity}>
          <UserAvatar name={profile.name} photoUri={profile.photoUri} size={38} />
          <Text style={styles.cardTitle}>{profile.name}</Text>
        </View>
        <Text style={styles.cardTitle}>{destination}</Text>
        <View style={styles.completionStats}>
          <View><Text style={styles.statValue}>8.4 km</Text><Text style={styles.sectionLabel}>DISTANCE</Text></View>
          <View><Text style={styles.statValue}>24 min</Text><Text style={styles.sectionLabel}>DURATION</Text></View>
        </View>
        <Badge label="SHARING ENDED" />
      </Surface>
      <PrimaryButton label="Back to dashboard" onPress={() => goTo('home', true)} />
      {arrived ? (
        <LinkButton
          label="View journey completion notification"
          onPress={() => goTo(buildJourneySummaryPath({
            destination,
            traveller: profile.name,
            when: 'Today · 7:42 PM',
            stats: '8.4 km · 24 min',
            kind: 'mine',
          }))}
        />
      ) : null}
    </ScreenPage>
  );
}

export function JourneyHistoryScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { profile } = useSafeSphereDemo();
  const rows = [
    { destination: 'Packages Mall', when: 'Today · 7:42 PM', stats: '8.4 km · 24 min', traveller: profile.name, kind: 'mine' as const },
    { destination: 'University', when: 'Yesterday · 5:18 PM', stats: '5.2 km · 17 min', traveller: profile.name, kind: 'mine' as const },
    { destination: 'Gulberg III', when: 'Yesterday · 8:15 PM', stats: '4.1 km · 31 min', traveller: 'Sara Khan', kind: 'shared' as const },
    { destination: 'Liberty Market', when: '12 Nov · 2:06 PM', stats: '3.1 km · 11 min', traveller: profile.name, kind: 'mine' as const },
  ];
  const [filter, setFilter] = useState<'all' | 'mine' | 'shared'>('all');
  const filters = [
    { id: 'all' as const, label: 'ALL JOURNEYS' },
    { id: 'mine' as const, label: 'MY JOURNEYS' },
    { id: 'shared' as const, label: 'SHARED WITH ME' },
  ];
  const filteredRows = filter === 'all' ? rows : rows.filter((row) => row.kind === filter);
  return (
    <ScreenPage tabs activeTab="journeys">
      <BrandHeader showProfileAction card />
      <Heading title="Journey history" subtitle="Browse completed journeys you've taken or followed." />
      <View style={styles.filterRow}>
        {filters.map((item) => (
          <Pressable key={item.id} onPress={() => setFilter(item.id)}>
            <Badge label={item.label} tone={filter === item.id ? 'teal' : 'gray'} />
          </Pressable>
        ))}
      </View>
      {filteredRows.map((row) => (
        <Pressable
          key={`${row.kind}-${row.destination}`}
          onPress={() => goTo(buildJourneySummaryPath(row))}
          style={styles.historyRow}>
          <View style={styles.historyCheck}>
            <UserAvatar name={row.traveller} photoUri={row.kind === 'mine' ? profile.photoUri : null} size={42} />
          </View>
          <View style={styles.historyCopy}>
            <Text style={styles.cardTitle}>{row.destination}</Text>
            <Text style={styles.bodyMuted}>{row.traveller} · {row.when}</Text>
            <Text style={styles.historyStats}>{row.stats}</Text>
          </View>
          <Text style={styles.rowArrow}>›</Text>
        </Pressable>
      ))}
    </ScreenPage>
  );
}

export function JourneyNotificationScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { profile } = useSafeSphereDemo();
  const params = useLocalSearchParams<{ destination?: string; traveller?: string; when?: string; stats?: string; kind?: string }>();
  const destination = typeof params.destination === 'string' ? params.destination : 'Packages Mall';
  const traveller = typeof params.traveller === 'string' ? params.traveller : profile.name;
  const when = typeof params.when === 'string' ? params.when : 'Today · 7:42 PM';
  const stats = typeof params.stats === 'string' ? params.stats : '8.4 km · 24 min';
  const isShared = params.kind === 'shared';
  return (
    <ScreenPage>
      <BrandHeader />
      <Heading
        title="Journey completed"
        subtitle={isShared ? `${traveller}'s shared journey has ended.` : `${traveller} reached the destination and ended live journey sharing.`}
      />
      <Surface style={styles.notificationCard}>
        <View style={styles.completionIdentity}>
          <UserAvatar name={traveller} photoUri={!isShared && traveller === profile.name ? profile.photoUri : null} size={42} />
          <Text style={styles.cardTitle}>{traveller}</Text>
        </View>
        <Text style={styles.bodyMuted}>Arrived at {destination}</Text>
        <Text style={styles.historyStats}>Journey completed · {when} · {stats}</Text>
      </Surface>
      <PrimaryButton label="View journey summary" onPress={() => goTo('history')} />
      <Text style={styles.helperText}>Live location sharing has ended.</Text>
    </ScreenPage>
  );
}

function buildJourneySummaryPath(row: {
  destination: string;
  traveller: string;
  when: string;
  stats: string;
  kind: 'mine' | 'shared';
}) {
  const query = `destination=${encodeURIComponent(row.destination)}`
    + `&traveller=${encodeURIComponent(row.traveller)}`
    + `&when=${encodeURIComponent(row.when)}`
    + `&stats=${encodeURIComponent(row.stats)}`
    + `&kind=${encodeURIComponent(row.kind)}`;
  return `journey-notification?${query}`;
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
  greetingRow: { marginTop: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { color: palette.muted, fontSize: 13 },
  userName: { color: palette.heading, fontSize: 29, lineHeight: 36, fontWeight: '700' },
  plannerCard: { marginTop: 18, paddingVertical: 16, backgroundColor: palette.navy, borderColor: palette.navy, gap: 5 },
  sectionHeading: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  bodyMuted: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  bodyText: { color: palette.text, fontSize: 13, lineHeight: 19 },
  sectionLabel: { marginTop: 22, marginBottom: 10, color: palette.text, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  quickRow: { flexDirection: 'row', gap: 14 },
  quickTile: { flex: 1, minHeight: 86, padding: 14, justifyContent: 'space-between', borderRadius: 14, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  quickSymbol: { width: 30, height: 30 },
  quickLabel: { color: palette.text, fontSize: 12, fontWeight: '600' },
  sosTile: { backgroundColor: palette.paleRed, borderColor: palette.paleRed },
  redText: { color: palette.red },
  pressed: { opacity: 0.82 },
  recentCard: { minHeight: 72, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingVertical: 12 },
  sharedWithMeCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sharedCardCopy: { flex: 1, gap: 4 },
  cardTitle: { color: palette.text, fontSize: 13, fontWeight: '700' },
  planButton: { height: 46, marginTop: 4, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 10, backgroundColor: palette.teal },
  planButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  searchBox: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, paddingHorizontal: 14, borderRadius: 12, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  searchIcon: { color: palette.teal, fontSize: 20 },
  searchInput: { flex: 1, color: palette.text, fontSize: 13 },
  placeRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  placeIcon: { width: 24, color: palette.teal, fontSize: 17, textAlign: 'center' },
  recentSearch: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 12 },
  searchClock: { width: 20, color: palette.muted, fontSize: 15, textAlign: 'center' },
  currentDestination: { marginTop: 16, color: palette.muted, fontSize: 11 },
  previewMap: { marginTop: 18 },
  destinationCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingVertical: 12 },
  destinationCopy: { gap: 3 },
  tripStats: { alignItems: 'flex-end' },
  statValue: { color: palette.text, fontSize: 15, fontWeight: '700' },
  contactChoices: { flexDirection: 'row', gap: 8 },
  contactChip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 18, backgroundColor: palette.background },
  contactChipSelected: { backgroundColor: palette.paleBlue },
  contactChipText: { color: palette.muted, fontSize: 11 },
  contactChipTextSelected: { color: palette.teal, fontWeight: '700' },
  helperText: { marginTop: 12, marginBottom: 14, color: palette.muted, fontSize: 11, lineHeight: 16 },
  activePage: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  activeMap: { height: 570, paddingTop: 31, paddingHorizontal: 18, backgroundColor: palette.map },
  activeRoute: { position: 'absolute', left: 0, right: 0, top: 10, borderRadius: 0 },
  liveCard: { padding: 12, borderRadius: 14, backgroundColor: palette.white, gap: 4 },
  liveIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  liveIdentityCopy: { flex: 1, gap: 4 },
  activeSosButton: { position: 'absolute', left: 40, right: 40, top: 466 },
  journeyPanel: { marginTop: -24, padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: palette.white },
  eta: { marginTop: 2, color: palette.heading, fontSize: 24, fontWeight: '700' },
  progressTrack: { height: 4, marginVertical: 12, borderRadius: 3, backgroundColor: palette.border },
  progressFill: { width: '58%', height: 4, borderRadius: 3, backgroundColor: palette.teal },
  activeActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  successIcon: { width: 84, height: 84, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 46 },
  successCircle: { position: 'absolute', width: '100%', height: '100%', borderRadius: 42 },
  successGlyph: { width: 44, height: 44 },
  completionCard: { marginTop: 28, gap: 12, backgroundColor: palette.paleTeal, borderColor: palette.paleTeal },
  completionStats: { flexDirection: 'row', justifyContent: 'space-between' },
  filterRow: { flexDirection: 'row', gap: 10, marginVertical: 14 },
  historyRow: { minHeight: 92, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12, padding: 14, borderRadius: 14, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border },
  historyCheck: { width: 42, height: 42, borderRadius: 21, backgroundColor: palette.paleTeal, alignItems: 'center', justifyContent: 'center' },
  historyCopy: { flex: 1, gap: 2 },
  historyStats: { color: palette.teal, fontSize: 11, marginTop: 2 },
  rowArrow: { color: palette.muted, fontSize: 22 },
  notificationCard: { marginTop: 36, padding: 20, gap: 12, backgroundColor: palette.paleTeal, borderColor: palette.paleTeal },
  completionIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
}
