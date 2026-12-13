import { useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';

import { useSafeSphereDemo, type ThemePalette } from './state';
import { Badge, BrandHeader, goTo, Heading, LinkButton, PrimaryButton, ScreenPage, Surface } from './ui';
import { UserAvatar } from './user-avatar';
import { useJourneyLocation, type JourneyFix } from '@/features/location/use-journey-location';
import { startBackgroundJourneyTracking, stopBackgroundJourneyTracking } from '@/features/location/background-journey';
import { DEMO_DESTINATIONS, findDemoDestination } from '@/features/map/destinations';
import { distanceFromRouteMeters, distanceToDestinationMeters } from '@/features/map/geometry';
import { JourneyMap } from '../../features/map/journey-map';
import { getDrivingRoute, getPlace, searchPlaces, type MapDestination, type PlaceSuggestion } from '@/services/maps';
import { createJourney, finishJourney as finishCloudJourney, listJourneyHistory, updateJourneyLocation } from '@/services/journeys';
import { raiseJourneyAlert } from '@/services/safety';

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
            <Text style={styles.cardTitle}>No saved journeys yet</Text>
            <Text style={styles.bodyMuted}>Completed journeys will appear here.</Text>
          </View>
          <Badge label="NONE" />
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
  const { destination, setDestination, setSelectedDestination, setPlannedRoute } = useSafeSphereDemo();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const saved = DEMO_DESTINATIONS.slice(0, 2);
  useEffect(() => {
    if (query.trim().length < 3) return;
    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      void searchPlaces(query.trim())
        .then((places) => { if (active) { setSuggestions(places); setSearchError(null); } })
        .catch((error: unknown) => { if (active) setSearchError(error instanceof Error ? error.message : 'Place search is unavailable.'); })
        .finally(() => { if (active) setSearching(false); });
    }, 1000);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);
  const choose = async (place: MapDestination | PlaceSuggestion) => {
    try {
      const resolved = 'latitude' in place ? place : await getPlace(place.placeId);
      setSelectedDestination(resolved);
      setPlannedRoute(null);
      setDestination(resolved.name);
    } catch (error) {
      Alert.alert('Could not load destination', error instanceof Error ? error.message : 'Try another result.');
      return;
    }
    goTo('route-preview');
  };
  const filtered = DEMO_DESTINATIONS.filter((place) => `${place.name} ${place.address}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <ScreenPage>
      <BrandHeader />
      <Heading title="Where to?" subtitle="Choose a destination to preview your route." back />
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={(value) => { setQuery(value); setSuggestions([]); setSearchError(null); setSearching(false); }}
          placeholder="Search destination or address"
          placeholderTextColor={activePalette.muted}
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={() => { if (suggestions.length === 1) void choose(suggestions[0]); else if (filtered.length === 1) void choose(filtered[0]); }}
        />
      </View>
      <Text style={styles.sectionLabel}>SAVED PLACES</Text>
      {saved.map((place) => (
        <Pressable key={place.id} onPress={() => void choose(place)} style={styles.placeRow}>
          <Text style={styles.placeIcon}>⌖</Text>
          <View>
            <Text style={styles.cardTitle}>{place.name}</Text>
            <Text style={styles.bodyMuted}>{place.address}</Text>
          </View>
        </Pressable>
      ))}
      <Text style={styles.sectionLabel}>{query.trim().length >= 3 ? 'OPENSTREETMAP RESULTS' : 'POPULAR IN LAHORE'}</Text>
      {searching ? <Text style={styles.bodyMuted}>Searching OpenStreetMap…</Text> : null}
      {(query.trim().length >= 3 ? suggestions : filtered).map((place) => (
        <Pressable key={'placeId' in place ? place.placeId : place.id} onPress={() => void choose(place)} style={styles.recentSearch}>
          <Text style={styles.searchClock}>◷</Text>
          <View><Text style={styles.bodyText}>{place.name}</Text><Text style={styles.bodyMuted}>{place.address}</Text></View>
        </Pressable>
      ))}
      {query.trim().length >= 3 && searchError ? <Text style={styles.redText}>{searchError}</Text> : null}
      {query.trim().length >= 3 && !searching && suggestions.length === 0 && !searchError ? <Text style={styles.helperText}>No places found. Try a different search.</Text> : null}
      {destination ? <Text style={styles.currentDestination}>Last destination: {destination}</Text> : null}
    </ScreenPage>
  );
}

export function RoutePreviewScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, selectedDestination: savedDestination, plannedRoute, setPlannedRoute, setArrived, contacts, setJourneySharedWithUids } = useSafeSphereDemo();
  const selectedDestination = savedDestination ?? findDemoDestination(destination);
  const [origin, setOrigin] = useState<JourneyFix | null>(null);
  const [routeLoading, setRouteLoading] = useState(true);
  const [routeError, setRouteError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') throw new Error('Allow location access to calculate a route from your current position.');
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const start = { latitude: current.coords.latitude, longitude: current.coords.longitude, accuracy: current.coords.accuracy, timestamp: current.timestamp };
        if (!active) return;
        setOrigin(start);
        const route = await getDrivingRoute(start, selectedDestination);
        if (active) { setPlannedRoute(route); setRouteError(null); }
      } catch (error) {
        if (active) { setRouteError(error instanceof Error ? error.message : 'Could not calculate this route.'); setPlannedRoute(null); }
      } finally { if (active) setRouteLoading(false); }
    })();
    return () => { active = false; };
  }, [selectedDestination, selectedDestination.placeId, selectedDestination.latitude, selectedDestination.longitude, setPlannedRoute]);
  const acceptedContacts = contacts.filter((contact) => contact.status === 'accepted' && contact.contactUid);
  const [shared, setShared] = useState<string[]>([]);
  const toggle = (uid: string) => {
    if (shared.includes(uid)) { setShared((list) => list.filter((item) => item !== uid)); return; }
    if (shared.length >= 5) { Alert.alert('Maximum reached', 'A journey can be shared with up to five trusted contacts on the free plan.'); return; }
    setShared((list) => [...list, uid]);
  };
  const start = () => {
    setArrived(false);
    setJourneySharedWithUids(shared);
    goTo('location-permission?returnTo=active-journey');
  };

  return (
    <ScreenPage>
      <BrandHeader back />
      <Heading title="Your route is ready" subtitle="Review the journey before sharing it." />
      <JourneyMap destination={selectedDestination} fix={origin} route={plannedRoute} />
      <Text style={styles.helperText}>{routeError ?? (routeLoading ? 'Getting your current location and road route…' : 'OpenStreetMap road directions · estimated travel time')}</Text>
      <Surface style={styles.destinationCard}>
        <View style={styles.destinationCopy}>
          <Text style={styles.cardTitle}>{selectedDestination.name}</Text>
          <Text style={styles.bodyMuted}>{selectedDestination.address}</Text>
          <Badge label={plannedRoute ? 'ROAD ROUTE' : 'ROUTE UNAVAILABLE'} />
        </View>
        <View style={styles.tripStats}>
          <Text style={styles.statValue}>{plannedRoute ? `${Math.max(1, Math.round(plannedRoute.durationSeconds / 60))} min` : 'ETA —'}</Text>
          <Text style={styles.bodyMuted}>{plannedRoute ? `${(plannedRoute.distanceMeters / 1000).toFixed(1)} km` : 'Distance —'}</Text>
        </View>
      </Surface>
      <Text style={styles.sectionLabel}>SHARE JOURNEY WITH</Text>
      <View style={styles.contactChoices}>
        {acceptedContacts.map((contact) => {
          const selected = Boolean(contact.contactUid && shared.includes(contact.contactUid));
          return (
            <Pressable
              key={contact.email || contact.name}
              onPress={() => contact.contactUid && toggle(contact.contactUid)}
              style={[styles.contactChip, selected && styles.contactChipSelected]}>
              <UserAvatar name={contact.name} photoUri={contact.photoUri} size={26} />
              <Text style={[styles.contactChipText, selected && styles.contactChipTextSelected]}>{contact.name} {selected ? '✓' : '+'}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.helperText}>{acceptedContacts.length ? 'Only contacts who accepted an account invitation can be selected.' : 'Contacts are pending until they accept from their own authenticated account. This journey will stay private to your account for now.'}</Text>
      <PrimaryButton label="Start journey" tone="teal" disabled={routeLoading || !plannedRoute || !origin} onPress={start} />
    </ScreenPage>
  );
}

export function ActiveJourneyScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { destination, selectedDestination: savedDestination, plannedRoute, setArrived, setOwnJourneyActive, profile, ownJourneyActive, journeySharedWithUids, setActiveJourneyId } = useSafeSphereDemo();
  const selectedDestination = savedDestination ?? findDemoDestination(destination);
  const [journeyId, setJourneyId] = useState<string | null>(null);
  const [journeyError, setJourneyError] = useState<string | null>(null);
  const [locationSynced, setLocationSynced] = useState(false);
  const [backgroundTracking, setBackgroundTracking] = useState(false);
  const deviationReported = useRef(false);
  const arrivalReported = useRef(false);
  const { fix, error: locationError } = useJourneyLocation(ownJourneyActive);
  useEffect(() => {
    if (!ownJourneyActive || journeyId || !plannedRoute) return;
    let active = true;
    void createJourney({ destination, destinationPlaceId: selectedDestination.placeId, destinationLocation: { latitude: selectedDestination.latitude, longitude: selectedDestination.longitude }, ownerName: profile.name || 'SafeSphere user', sharedWithUids: journeySharedWithUids })
      .then((id) => {
        if (!active) return;
        setJourneyId(id);
        setActiveJourneyId(id);
        void startBackgroundJourneyTracking({ id, destination: { latitude: selectedDestination.latitude, longitude: selectedDestination.longitude }, route: plannedRoute })
          .then(setBackgroundTracking)
          .catch(() => setBackgroundTracking(false));
      })
      .catch((error: unknown) => {
        if (!active) return;
        setJourneyError(error instanceof Error ? error.message : 'Could not start journey sharing.');
        setOwnJourneyActive(false);
      });
    return () => { active = false; };
  }, [destination, journeySharedWithUids, journeyId, ownJourneyActive, plannedRoute, selectedDestination.latitude, selectedDestination.longitude, selectedDestination.placeId, profile.name, setOwnJourneyActive, setActiveJourneyId]);
  const lastWrite = useRef(0);
  useEffect(() => {
    if (!journeyId || !fix || Date.now() - lastWrite.current < 10_000) return;
    lastWrite.current = Date.now();
    void updateJourneyLocation(journeyId, fix)
      .then(() => setLocationSynced(true))
      .catch((error: unknown) => { setLocationSynced(false); setJourneyError(error instanceof Error ? error.message : 'Location could not be shared.'); });
  }, [fix, journeyId]);
  useEffect(() => {
    if (!journeyId || !fix || !plannedRoute || (fix.accuracy ?? 999) > 80 || arrivalReported.current) return;
    const deviationMeters = distanceFromRouteMeters(fix, plannedRoute);
    if (deviationMeters > 120 && !deviationReported.current) {
      deviationReported.current = true;
      void raiseJourneyAlert(journeyId, 'deviation').catch((error: unknown) => setJourneyError(error instanceof Error ? error.message : 'Route deviation alert could not be sent.'));
    } else if (deviationMeters < 70) deviationReported.current = false;
    if (distanceToDestinationMeters(fix, selectedDestination) <= 75) {
      arrivalReported.current = true;
      void raiseJourneyAlert(journeyId, 'arrived').then(() => {
        void stopBackgroundJourneyTracking();
        setArrived(true);
        setOwnJourneyActive(false);
        setActiveJourneyId(null);
        goTo('journey-complete', true);
      }).catch((error: unknown) => { arrivalReported.current = false; setJourneyError(error instanceof Error ? error.message : 'Arrival could not be recorded.'); });
    }
  }, [fix, journeyId, plannedRoute, selectedDestination, setActiveJourneyId, setArrived, setOwnJourneyActive]);
  const finishJourney = async (arrivedSafely: boolean) => {
    if (journeyId) {
      try { await finishCloudJourney(journeyId, arrivedSafely); }
      catch (error) { Alert.alert('Could not stop sharing', error instanceof Error ? error.message : 'Try again when you have a connection.'); return; }
    }
    await stopBackgroundJourneyTracking().catch(() => undefined);
    setArrived(arrivedSafely);
    setOwnJourneyActive(false);
    setActiveJourneyId(null);
    goTo('journey-complete');
  };
  const endJourney = () => {
    Alert.alert(
      'Stop sharing this journey?',
      'People selected for this journey will no longer see your latest location.',
      [
        { text: 'Keep sharing', style: 'cancel' },
        { text: 'Stop sharing', style: 'destructive', onPress: () => { void finishJourney(false); } },
      ]
    );
  };
  return (
    <ScreenPage contentStyle={styles.activePage}>
      <View style={styles.activeMap}>
        <JourneyMap destination={selectedDestination} fix={fix} route={plannedRoute} mode="active" />
        <View style={styles.liveCard}>
          <View style={styles.liveIdentity}>
            <UserAvatar name={profile.name} photoUri={profile.photoUri} size={38} />
            <View style={styles.liveIdentityCopy}>
              <Badge label={journeyId && fix && locationSynced ? 'LIVE LOCATION' : 'STARTING'} />
              <Text style={styles.bodyText}>On your way to {destination}</Text>
            </View>
          </View>
        </View>
        <View style={styles.activeSosButton}>
          <PrimaryButton label="SOS" tone="red" onPress={() => goTo('sos?returnTo=active-journey')} />
        </View>
      </View>
      <View style={styles.journeyPanel}>
        <Text style={styles.sectionLabel}>JOURNEY STATUS</Text>
        <Text style={styles.eta}>{backgroundTracking ? 'Tracking in the background' : 'Tracking while SafeSphere is open'}</Text>
        {!backgroundTracking ? <Text style={styles.bodyMuted}>Allow background location to keep sharing when you switch apps.</Text> : null}
        <Text style={styles.bodyMuted}>{plannedRoute ? `ETA ${Math.max(1, Math.round(plannedRoute.durationSeconds / 60))} min · ${(plannedRoute.distanceMeters / 1000).toFixed(1)} km planned` : 'Route estimate unavailable.'}</Text>
        {fix ? <Text style={styles.bodyMuted}>Location {fix.latitude.toFixed(4)}, {fix.longitude.toFixed(4)} · ±{Math.round(fix.accuracy ?? 0)} m</Text> : null}
        {locationError || journeyError ? <Text style={styles.redText}>{locationError ?? journeyError}</Text> : null}
        {journeyError ? <LinkButton label="Back to journey setup" onPress={() => goTo('route-preview', true)} /> : null}
        <Badge label={`Shared with ${journeySharedWithUids.length} accepted contacts`} />
        <View style={styles.activeActions}>
          <PrimaryButton label="I've arrived" tone="teal" disabled={!journeyId} onPress={() => { void finishJourney(true); }} />
          <PrimaryButton label="Stop sharing" outline disabled={!journeyId} onPress={endJourney} />
        </View>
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
        <Text style={styles.bodyMuted}>Route distance and duration are not recorded.</Text>
        <Badge label="SHARING ENDED" />
      </Surface>
      <PrimaryButton label="Back to dashboard" onPress={() => goTo('home', true)} />
      {arrived ? (
        <LinkButton
          label="View journey completion notification"
          onPress={() => goTo(buildJourneySummaryPath({
            destination,
            traveller: profile.name,
            when: new Date().toLocaleString(),
            stats: 'Route metrics unavailable',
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
  const { profile, user } = useSafeSphereDemo();
  const [rows, setRows] = useState<{ destination: string; when: string; stats: string; traveller: string; kind: 'mine' | 'shared' }[]>([]);
  useEffect(() => {
    let active = true;
    if (!user) return;
    void listJourneyHistory(user.uid).then((items) => { if (active) setRows(items); }).catch(() => { if (active) setRows([]); });
    return () => { active = false; };
  }, [user]);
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
      {!filteredRows.length ? <Text style={styles.bodyMuted}>No saved journeys yet.</Text> : null}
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
