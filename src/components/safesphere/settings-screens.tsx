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
      <Heading title="Notifications" subtitle="Choose which safety updates you want to see in this demo." />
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
      <Text style={styles.note}>These preferences are saved for this session only. Push notifications are not connected in the prototype.</Text>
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
        <Text style={styles.copy}>Choose a destination, select trusted contacts, and start a journey to share your progress in this demo.</Text>
      </Surface>
      <Surface style={styles.helpCard}>
        <Text style={styles.title}>What happens when I send an SOS?</Text>
        <Text style={styles.copy}>The prototype shows a confirmation flow. It does not send a real alert or contact emergency services.</Text>
      </Surface>
      <Surface style={styles.helpCard}>
        <Text style={styles.title}>Is location tracking live?</Text>
        <Text style={styles.copy}>No. Routes and location updates are simulated. Do not rely on this prototype for emergency response.</Text>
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
