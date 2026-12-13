import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { distanceFromRouteMeters, distanceToDestinationMeters } from '@/features/map/geometry';
import { updateJourneyLocation, type JourneyLocation } from '@/services/journeys';
import { raiseJourneyAlert } from '@/services/safety';
import type { DrivingRoute } from '@/services/maps';

const TASK = 'safesphere-active-journey-location';
const JOURNEY_KEY = 'safesphere.activeJourney';
type ActiveJourney = { id: string; destination: { latitude: number; longitude: number }; route: DrivingRoute; arrivedReported?: boolean; deviationReported?: boolean };
let taskProcessing = false;

if (!TaskManager.isTaskDefined(TASK)) {
  TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length || taskProcessing) return;
    taskProcessing = true;
    try {
    const journeyJson = await AsyncStorage.getItem(JOURNEY_KEY);
    if (!journeyJson) return;
    const journey = JSON.parse(journeyJson) as ActiveJourney;
    const latest = data.locations[data.locations.length - 1];
    const fix: JourneyLocation = {
      latitude: latest.coords.latitude,
      longitude: latest.coords.longitude,
      accuracy: latest.coords.accuracy,
      timestamp: latest.timestamp,
    };
    try {
      await updateJourneyLocation(journey.id, fix);
      if ((fix.accuracy ?? 999) <= 80 && !journey.arrivedReported) {
        const distanceFromRoute = distanceFromRouteMeters(fix, journey.route);
        if (distanceFromRoute > 120 && !journey.deviationReported) {
          await raiseJourneyAlert(journey.id, 'deviation');
          journey.deviationReported = true;
          await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
        } else if (distanceFromRoute < 70 && journey.deviationReported) {
          journey.deviationReported = false;
          await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
        }
      }
      if (!journey.arrivedReported && (fix.accuracy ?? 999) <= 80 && distanceToDestinationMeters(fix, journey.destination) <= 75) {
        journey.arrivedReported = true;
        await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
        await raiseJourneyAlert(journey.id, 'arrived');
        await Location.stopLocationUpdatesAsync(TASK);
        await AsyncStorage.removeItem(JOURNEY_KEY);
      }
    } catch {
      // Keep the task registered; a later location event can retry while the device is online.
    }
    } finally {
      taskProcessing = false;
    }
  });
}

export async function startBackgroundJourneyTracking(journey: ActiveJourney) {
  if (Platform.OS === 'web') return false;
  const foreground = await Location.getForegroundPermissionsAsync();
  if (foreground.status !== 'granted') return false;
  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== 'granted') return false;

  await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
  const alreadyRunning = await Location.hasStartedLocationUpdatesAsync(TASK);
  if (!alreadyRunning) {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: 25,
      timeInterval: 15_000,
      deferredUpdatesInterval: 30_000,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      ...(Platform.OS === 'android' ? { foregroundService: { notificationTitle: 'SafeSphere journey active', notificationBody: 'Sharing your location with your trusted contacts.', notificationColor: '#087F8C' } } : {}),
    });
  }
  return true;
}

export async function stopBackgroundJourneyTracking() {
  if (Platform.OS === 'web') return;
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
  await AsyncStorage.removeItem(JOURNEY_KEY);
}
