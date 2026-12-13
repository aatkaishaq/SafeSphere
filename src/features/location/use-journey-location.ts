import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type JourneyFix = { latitude: number; longitude: number; accuracy: number | null; timestamp: number };

export function useJourneyLocation(enabled: boolean) {
  const [fix, setFix] = useState<JourneyFix | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    void (async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (permission.status !== 'granted') throw new Error('Location permission is unavailable. Stop and restart the journey to try again.');
        if (!(await Location.hasServicesEnabledAsync())) throw new Error('Device location is turned off. Turn it on to share journey progress.');
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        const current = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced, mayShowUserSettingsDialog: true }),
          new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => reject(new Error('Timed out waiting for GPS. Move to a place with a clearer signal and try again.')), 15000);
          }),
        ]).finally(() => { if (timeoutId) clearTimeout(timeoutId); });
        if (!active) return;
        setFix({ latitude: current.coords.latitude, longitude: current.coords.longitude, accuracy: current.coords.accuracy, timestamp: current.timestamp });
        subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 25, timeInterval: 15000 }, (location) => {
          if (!active || Date.now() - location.timestamp > 120000) return;
          setFix({ latitude: location.coords.latitude, longitude: location.coords.longitude, accuracy: location.coords.accuracy, timestamp: location.timestamp });
        });
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not read your device location.');
      }
    })();
    return () => { active = false; subscription?.remove(); };
  }, [enabled]);

  return { fix, error };
}
