import { Camera, GeoJSONSource, Layer, Map, Marker, TransformRequestManager, type CameraRef, type StyleSpecification } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { JourneyFix } from '@/features/location/use-journey-location';
import type { DrivingRoute, MapDestination } from '@/services/maps';

const mapStyle: StyleSpecification = {
  version: 8,
  sources: {
    openstreetmap: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'openstreetmap', type: 'raster', source: 'openstreetmap' }],
};

TransformRequestManager.addHeader({ id: 'safesphere-openstreetmap-user-agent', match: 'tile.openstreetmap.org', name: 'User-Agent', value: 'SafeSphere/1.0' });

export function JourneyMap({ destination, fix, route, mode = 'preview' }: {
  destination: MapDestination;
  fix?: JourneyFix | null;
  route?: DrivingRoute | null;
  mode?: 'preview' | 'active';
}) {
  const camera = useRef<CameraRef>(null);
  const centerLatitude = fix?.latitude ?? destination.latitude;
  const centerLongitude = fix?.longitude ?? destination.longitude;
  const center: [number, number] = [centerLongitude, centerLatitude];
  const line = useMemo(() => ({
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates: route?.coordinates.map(({ latitude, longitude }) => [longitude, latitude]) ?? [] },
  }), [route]);
  const routeCenter = useMemo(() => {
    const points = route?.coordinates;
    if (!points?.length) return [centerLongitude, centerLatitude] as [number, number];
    const bounds = points.reduce((value, point) => ({
      west: Math.min(value.west, point.longitude), east: Math.max(value.east, point.longitude),
      south: Math.min(value.south, point.latitude), north: Math.max(value.north, point.latitude),
    }), { west: points[0].longitude, east: points[0].longitude, south: points[0].latitude, north: points[0].latitude });
    return [(bounds.west + bounds.east) / 2, (bounds.south + bounds.north) / 2] as [number, number];
  }, [route, centerLatitude, centerLongitude]);
  const routeSpan = route?.coordinates.length ? Math.max(
    route.coordinates.reduce((max, point) => Math.max(max, Math.abs(point.latitude - routeCenter[1]), Math.abs(point.longitude - routeCenter[0])), 0) * 2,
    0.002,
  ) : 0;
  const routeZoom = routeSpan ? Math.max(8, Math.min(16, Math.floor(Math.log2(360 / routeSpan) - 1))) : 12;
  const zoom = mode === 'active' && fix ? 15 : route ? routeZoom : 12;
  const cameraCenter = mode === 'active' && fix ? center : route ? routeCenter : center;
  const cameraLatitude = cameraCenter[1];
  const cameraLongitude = cameraCenter[0];
  const latitude = fix?.latitude;
  const longitude = fix?.longitude;

  useEffect(() => {
    if (mode === 'active' && (latitude === undefined || longitude === undefined)) return;
    camera.current?.easeTo({ center: [cameraLongitude, cameraLatitude], zoom, duration: 450 });
  }, [latitude, longitude, cameraLatitude, cameraLongitude, zoom, mode]);

  return (
    <View style={[styles.frame, mode === 'active' ? styles.activeFrame : styles.previewFrame]}>
      <Map mapStyle={mapStyle} style={StyleSheet.absoluteFill} attribution attributionPosition={{ bottom: 18, right: 8 }} compass scaleBar>
        <Camera ref={camera} initialViewState={{ center: cameraCenter, zoom }} />
        {fix ? <Marker id="current-location" lngLat={[fix.longitude, fix.latitude]} anchor="center"><View style={styles.currentMarker} /></Marker> : null}
        <Marker id="destination" lngLat={[destination.longitude, destination.latitude]} anchor="bottom"><View style={styles.destinationMarker}><Text style={styles.destinationMarkerText}>●</Text></View></Marker>
        {route?.coordinates.length ? <GeoJSONSource id="planned-route" data={line}>
          <Layer id="planned-route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#087F8C', 'line-width': 5 }} />
        </GeoJSONSource> : null}
      </Map>
      <View pointerEvents="none" style={styles.attribution}><Text style={styles.attributionText}>© OpenStreetMap contributors</Text></View>
      {route ? <View pointerEvents="none" style={styles.routeBadge}><Text style={styles.routeBadgeText}>OpenStreetMap driving route</Text></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#E7EEF0' },
  previewFrame: { height: 238, borderRadius: 18 },
  activeFrame: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  currentMarker: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#1577E8', borderWidth: 3, borderColor: '#FFFFFF' },
  destinationMarker: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#D9353E', borderColor: '#FFFFFF', borderWidth: 2 },
  destinationMarkerText: { color: '#FFFFFF', fontSize: 15, lineHeight: 18 },
  attribution: { position: 'absolute', left: 8, bottom: 5, backgroundColor: '#FFFFFFCC', paddingHorizontal: 5, borderRadius: 4 },
  attributionText: { color: '#34414A', fontSize: 9 },
  routeBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: '#FFFFFFE8', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  routeBadgeText: { color: '#15232D', fontSize: 10, fontWeight: '700' },
});
