import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeSphereDemo, type ThemePalette } from './state';
import { goTo, Heading, ScreenPage, Surface, BrandHeader } from './ui';
import { UserAvatar } from './user-avatar';

const settings = [
  { title: 'Appearance', detail: 'Choose Dark, Light or Pink', route: 'themes' },
  { title: 'Personal information', detail: 'Manage your details', route: 'personal-information' },
  { title: 'Privacy & location', detail: 'Control journey sharing', route: 'location-permission?returnTo=profile' },
  { title: 'Notifications', detail: 'Manage safety alerts', route: 'notifications' },
  { title: 'Help & support', detail: 'Get assistance', route: 'help-support' },
];

export function ProfileScreen() {
  const activePalette = useSafeSphereDemo().palette;
  const styles = useMemo(() => createStyles(activePalette), [activePalette]);
  const { palette, profile, signOut } = useSafeSphereDemo();
  const [signingOut, setSigningOut] = useState(false);
  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      goTo('sign-in', true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(`Could not sign out: ${message}`);
      } else {
        Alert.alert('Could not sign out', message);
      }
    } finally {
      setSigningOut(false);
    }
  };
  const confirmLogout = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Sign out of your SafeSphere account?')) void logout();
      return;
    }
    Alert.alert('Sign out', 'Sign out of your SafeSphere account?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => { void logout(); } },
    ]);
  };

  return (
    <ScreenPage tabs activeTab="profile">
      <BrandHeader card showAccent={false} />
      <Heading title="Your profile" subtitle="Manage your account and safety preferences." />
      <Surface style={[styles.profileCard, { backgroundColor: palette.navy, borderColor: palette.navy }]}>
        <UserAvatar name={profile.name} photoUri={profile.photoUri} size={62} />
        <View style={styles.identity}>
          <Text style={[styles.name, { color: '#FFFFFF' }]}>{profile.name}</Text>
          <Text style={[styles.email, { color: palette.onNavy }]}>{profile.email}</Text>
        </View>
      </Surface>
      <View style={styles.settingsList}>
        {settings.map((item) => (
          <Pressable key={item.title} onPress={() => goTo(item.route)} style={({ pressed }) => [pressed && styles.pressed]}>
            <Surface style={styles.settingRow}>
              <View style={styles.settingCopy}>
                <Text style={[styles.settingTitle, { color: palette.text }]}>{item.title}</Text>
                <Text style={[styles.settingDetail, { color: palette.muted }]}>{item.detail}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Surface>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={signingOut ? 'Signing out' : 'Log out'}
        accessibilityState={{ disabled: signingOut, busy: signingOut }}
        disabled={signingOut}
        onPress={confirmLogout}
        style={[styles.logoutButton, { backgroundColor: palette.white, borderColor: palette.red }, signingOut && styles.pressed]}>
        <Text style={[styles.logoutText, { color: palette.red }]}>{signingOut ? 'Signing out…' : 'Log out'}</Text>
      </Pressable>
    </ScreenPage>
  );
}

function createStyles(palette: ThemePalette) {
  return StyleSheet.create({
  profileCard: { minHeight: 108, flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 20, backgroundColor: palette.navy, borderColor: palette.navy },
  identity: { gap: 5 },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  email: { color: palette.onNavy, fontSize: 11 },
  settingsList: { gap: 10, marginTop: 18 },
  settingRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  settingCopy: { flex: 1, gap: 4 },
  settingTitle: { color: palette.text, fontSize: 12, fontWeight: '700' },
  settingDetail: { color: palette.muted, fontSize: 10 },
  chevron: { color: palette.muted, fontSize: 21 },
  logoutButton: { minHeight: 48, justifyContent: 'center', marginTop: 20, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1, borderColor: palette.red, backgroundColor: palette.white },
  logoutText: { color: palette.red, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
}
