import { useMemo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette } from './state';
import { BrandHeader, Heading, LinkButton, ScreenPage, Surface, goTo } from './ui';

export function NotificationsScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { alertPreferences, setAlertPreference } = useSafeSphereDemo();

  return (
    <ScreenPage>
      <BrandHeader back />
      <Heading title="Notifications" subtitle="Choose which live safety updates to show in SafeSphere." />
      <Surface style={styles.preferenceRow}>
        <View style={styles.preferenceCopy}>
          <Text style={styles.title}>Journey updates</Text>
          <Text style={styles.copy}>Arrival and journey-sharing status changes.</Text>
        </View>
        <Switch
          accessibilityLabel="Journey updates"
          value={alertPreferences.journeyUpdates}
          onValueChange={(enabled) => setAlertPreference('journeyUpdates', enabled)}
          trackColor={{ false: activePalette.border, true: activePalette.teal }}
        />
      </Surface>
      <Surface style={styles.preferenceRow}>
        <View style={styles.preferenceCopy}>
          <Text style={styles.title}>SOS alerts</Text>
          <Text style={styles.copy}>Emergency alerts from your safety circle.</Text>
        </View>
        <Switch
          accessibilityLabel="SOS alerts"
          value={alertPreferences.sosAlerts}
          onValueChange={(enabled) => setAlertPreference('sosAlerts', enabled)}
          trackColor={{ false: activePalette.border, true: activePalette.teal }}
        />
      </Surface>
      <Text style={styles.note}>With the free Firebase plan, live updates appear in SafeSphere while the recipient is online. Notifications while the app is closed require a separate message-sending server.</Text>
    </ScreenPage>
  );
}

export function HelpSupportScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);

  return (
    <ScreenPage>
      <BrandHeader back />
      <Heading title="Help & support" subtitle="Quick answers about using SafeSphere." />
      <Surface style={styles.helpCard}>
        <Text style={styles.title}>How does journey sharing work?</Text>
        <Text style={styles.copy}>Search OpenStreetMap places, review a road route, then share your active journey with accepted contacts.</Text>
      </Surface>
      <Surface style={styles.helpCard}>
        <Text style={styles.title}>What happens when I send an SOS?</Text>
        <Text style={styles.copy}>An SOS shares your current location with accepted contacts in the app. It does not contact emergency services.</Text>
      </Surface>
      <Surface style={styles.helpCard}>
        <Text style={styles.title}>Is location tracking live?</Text>
        <Text style={styles.copy}>Location sharing can continue in the background when you grant location permission. The operating system may stop it if you force close SafeSphere.</Text>
      </Surface>
      <LinkButton label="Open trusted contacts" onPress={() => goTo('contacts')} />
    </ScreenPage>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
    preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    preferenceCopy: { flex: 1, gap: 4 },
    helpCard: { marginBottom: 12, gap: 6 },
    title: { color: palette.text, fontSize: 13, fontWeight: '700' },
    copy: { color: palette.muted, fontSize: 12, lineHeight: 18 },
    note: { marginTop: 10, color: palette.muted, fontSize: 11, lineHeight: 17 },
  });
}
