import { StyleSheet, Text, View } from 'react-native';

import type { JourneyFix } from '@/features/location/use-journey-location';
import type { DrivingRoute, MapDestination } from '@/services/maps';

export function JourneyMap({ destination, route }: { destination: MapDestination; fix?: JourneyFix | null; route?: DrivingRoute | null; mode?: 'preview' | 'active' }) {
  return (
    <View style={styles.frame}>
      <Text style={styles.title}>{destination.name}</Text>
      <Text style={styles.body}>{route ? `OpenStreetMap route · ${(route.distanceMeters / 1000).toFixed(1)} km` : destination.address}</Text>
      <Text style={styles.body}>Open the Android app to use its native OpenStreetMap map.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 238, borderRadius: 18, backgroundColor: '#E7EEF0', justifyContent: 'center', alignItems: 'center', padding: 18, gap: 8 },
  title: { fontWeight: '700', color: '#15232D', fontSize: 16 },
  body: { color: '#53626C', fontSize: 12, textAlign: 'center' },
});
