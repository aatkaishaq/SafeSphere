import type { JourneyFix } from '@/features/location/use-journey-location';
import type { DrivingRoute } from '@/services/maps';

const earthRadiusMeters = 6_371_000;
function haversine(a: JourneyFix | { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function distanceFromRouteMeters(point: JourneyFix, route: DrivingRoute | null) {
  const coords = route?.coordinates;
  if (!coords || coords.length < 2) return Number.POSITIVE_INFINITY;
  let nearest = Number.POSITIVE_INFINITY;
  const rad = Math.PI / 180;
  const metersPerLatitude = earthRadiusMeters * rad;
  const metersPerLongitude = metersPerLatitude * Math.cos(point.latitude * rad);
  for (let i = 1; i < coords.length; i += 1) {
    const start = coords[i - 1];
    const end = coords[i];
    const ax = (start.longitude - point.longitude) * metersPerLongitude;
    const ay = (start.latitude - point.latitude) * metersPerLatitude;
    const bx = (end.longitude - point.longitude) * metersPerLongitude;
    const by = (end.latitude - point.latitude) * metersPerLatitude;
    const dx = bx - ax;
    const dy = by - ay;
    const length = dx * dx + dy * dy;
    const projection = length ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length)) : 0;
    nearest = Math.min(nearest, Math.hypot(ax + projection * dx, ay + projection * dy));
  }
  return nearest;
}

export function distanceToDestinationMeters(point: JourneyFix, destination: { latitude: number; longitude: number }) {
  return haversine(point, destination);
}
