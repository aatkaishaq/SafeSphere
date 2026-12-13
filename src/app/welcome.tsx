import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { goTo } from '@/components/safesphere/ui';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
import { useSafeSphereDemo } from '@/components/safesphere/state';
import { SafeAreaView } from 'react-native-safe-area-context';

const colors = {
  background: '#EEF2F4',
  navy: '#091321',
  muted: '#6E7D8F',
  teal: '#0A8785',
  paleBlue: '#BFD4E0',
  white: '#FFFFFF',
};

export default function WelcomeScreen() {
  const { user, authReady } = useSafeSphereDemo();
  useEffect(() => { if (authReady && user) goTo('home', true); }, [authReady, user]);

  if (!authReady || user) {
    return <SafeAreaView style={[styles.safeArea, styles.loading]}><ActivityIndicator color={colors.teal} /><Text style={styles.subtitle}>Restoring your account…</Text></SafeAreaView>;
  }
  const openChoice = (action: 'sign-in' | 'create-account') => {
    goTo(action);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.page} bounces={false}>
        <View style={styles.brandRow}>
          <View style={styles.brandLockup}>
            <SymbolView
              name={{ ios: 'shield.fill', android: 'shield', web: 'shield' }}
              size={18}
              tintColor={colors.teal}
              style={styles.brandLogo}
              accessibilityLabel="SafeSphere shield logo"
            />
            <Text style={styles.brandName}>SafeSphere</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>PERSONAL SAFETY, REIMAGINED</Text>
          <Text style={styles.title}>Every journey, with peace of mind.</Text>
          <Text style={styles.subtitle}>
            Keep the people you trust close while you travel.
          </Text>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.cardTitle}>Your safety circle, always connected.</Text>
          <Text style={styles.cardFeatures}>
            {'LIVE JOURNEYS  •  TRUSTED CONTACTS  •  SOS'}
          </Text>

          <Image
            source={require('@/assets/auth-halo.svg')}
            style={styles.halo}
            contentFit="contain"
            accessibilityLabel="Glow around the safety icon"
          />
          <Image
            source={require('@/assets/safety-pin.svg')}
            style={styles.safetyPin}
            contentFit="contain"
            accessibilityLabel="Safety location icon"
          />
          <SymbolView
            name={{ ios: 'shield.fill', android: 'shield', web: 'shield' }}
            size={22}
            tintColor={colors.white}
            style={styles.cardShieldLogo}
            accessibilityLabel="SafeSphere shield logo"
          />
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => openChoice('sign-in')}
            style={({ pressed }) => [styles.signInButton, pressed && styles.pressed]}>
            <Text style={styles.signInLabel}>Sign in</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => openChoice('create-account')}
            style={({ pressed }) => [styles.createAccountButton, pressed && styles.pressed]}>
            <Text style={styles.createAccountLabel}>Create account</Text>
          </Pressable>
        </View>

        <Text style={styles.privacyNote}>Your location is shared only when you choose.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  page: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 28,
  },
  brandRow: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandLogo: {
    width: 18,
    height: 18,
  },
  brandName: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  hero: {
    marginTop: 50,
  },
  eyebrow: {
    color: colors.teal,
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 14,
  },
  title: {
    marginTop: 17,
    color: colors.navy,
    fontSize: 31,
    fontWeight: '700',
    lineHeight: 38,
  },
  subtitle: {
    marginTop: 11,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  heroCard: {
    height: 190,
    marginTop: 52,
    borderRadius: 22,
    backgroundColor: colors.navy,
    overflow: 'hidden',
  },
  cardTitle: {
    position: 'absolute',
    left: 20,
    top: 42,
    width: 210,
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 24,
  },
  cardFeatures: {
    position: 'absolute',
    left: 20,
    top: 126,
    color: colors.paleBlue,
    fontSize: 9,
    fontWeight: '500',
    lineHeight: 14,
  },
  halo: {
    position: 'absolute',
    top: 10,
    right: 22,
    width: 104,
    height: 104,
  },
  safetyPin: {
    position: 'absolute',
    top: 42,
    right: 55,
    width: 38,
    height: 38,
  },
  cardShieldLogo: {
    position: 'absolute',
    top: 50,
    right: 63,
    width: 22,
    height: 22,
  },
  actions: {
    marginTop: 58,
    gap: 14,
  },
  signInButton: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: colors.navy,
  },
  signInLabel: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  createAccountButton: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  createAccountLabel: {
    color: colors.teal,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
  privacyNote: {
    marginTop: 31,
    marginLeft: 20,
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
  },
});
