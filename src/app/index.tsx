import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeSphereDemo } from '@/components/safesphere/state';

const NAVY = '#091321';

export default function SplashScreen() {
  const { authLoading, authUser } = useSafeSphereDemo();

  useEffect(() => {
    if (authLoading) return;

    const timer = setTimeout(() => {
      router.replace(authUser ? '/home' : '/welcome');
    }, 1800);

    return () => clearTimeout(timer);
  }, [authLoading, authUser]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <View style={styles.brandGroup}>
        <View style={styles.shieldMark}>
          <Image
            source={require('@/assets/shield-halo.svg')}
            style={styles.halo}
            contentFit="contain"
            accessibilityLabel="Soft glow behind the SafeSphere shield"
          />
          <Image
            source={require('@/assets/shield.svg')}
            style={styles.shield}
            contentFit="contain"
            accessibilityLabel="SafeSphere shield"
          />
          <SymbolView
            name={{ ios: 'shield.fill', android: 'shield', web: 'shield' }}
            size={52}
            tintColor="#FFFFFF"
            style={styles.shieldGlyph}
            accessibilityLabel="SafeSphere shield logo"
          />
        </View>

        <Text style={styles.wordmark}>SafeSphere</Text>
        <Text style={styles.tagline}>YOUR JOURNEY. YOUR SAFETY.</Text>
      </View>

      <Text style={styles.version}>VERSION 1.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: NAVY,
    alignItems: 'center',
  },
  brandGroup: {
    position: 'absolute',
    top: '30.8%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  shieldMark: {
    width: 130,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 130,
    height: 130,
  },
  shield: {
    width: 90,
    height: 90,
  },
  shieldGlyph: {
    position: 'absolute',
    left: 39,
    top: 39,
    width: 52,
    height: 52,
  },
  wordmark: {
    marginTop: 21,
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '700',
    lineHeight: 37,
    textAlign: 'center',
  },
  tagline: {
    color: '#B2D1D6',
    fontSize: 10,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.7,
    textAlign: 'center',
  },
  version: {
    position: 'absolute',
    bottom: 40,
    color: '#99B2BD',
    fontSize: 8,
    lineHeight: 13,
    textAlign: 'center',
  },
});
