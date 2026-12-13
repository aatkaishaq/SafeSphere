import { Stack } from 'expo-router';

import '@/features/location/background-journey';
import { SafeSphereProvider } from '@/components/safesphere/state';

const NAVY = '#091321';

export default function RootLayout() {
  return (
    <SafeSphereProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: NAVY },
        }}>
        <Stack.Screen
          name="index"
          options={{ animation: 'fade', animationDuration: 350, animationTypeForReplace: 'push' }}
        />
        <Stack.Screen
          name="welcome"
          options={{ animation: 'fade', animationDuration: 350, animationTypeForReplace: 'push' }}
        />
        <Stack.Screen name="[screen]" options={{ animation: 'none' }} />
      </Stack>
    </SafeSphereProvider>
  );
}
