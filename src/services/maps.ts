export type MapDestination = {
  placeId?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type PlaceSuggestion = { placeId: string; name: string; address: string };
export type DrivingRoute = {
  coordinates: { latitude: number; longitude: number }[];
  distanceMeters: number;
  durationSeconds: number;
};

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, unknown>;
};

function destinationFromFeature(feature: PhotonFeature): MapDestination | null {
  const coordinates = feature.geometry?.coordinates;
  const props = feature.properties;
  if (!coordinates || !props || !Number.isFinite(coordinates[0]) || !Number.isFinite(coordinates[1])) return null;
  const latitude = coordinates[1];
  const longitude = coordinates[0];
  const name = String(props.name ?? props.street ?? props.city ?? 'Selected place');
  const address = [props.housenumber, props.street, props.city, props.state, props.country]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join(', ');
  return { placeId: `${latitude},${longitude}`, name, address: address || name, latitude, longitude };
}

export async function searchPlaces(input: string, around?: { latitude: number; longitude: number }) {
  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', input.trim());
  url.searchParams.set('limit', '6');
  url.searchParams.set('lang', 'en');
  if (around) {
    url.searchParams.set('lat', String(around.latitude));
    url.searchParams.set('lon', String(around.longitude));
  }
  const response = await fetch(url.toString(), { headers: { Accept: 'application/geo+json', 'User-Agent': 'SafeSphere/1.0' } });
  if (!response.ok) throw new Error('Place search is temporarily unavailable. Try again shortly.');
  const data = await response.json() as { features?: PhotonFeature[] };
  return (data.features ?? []).map(destinationFromFeature).filter((place): place is MapDestination => place !== null).map((place) => ({ placeId: place.placeId!, name: place.name, address: place.address }));
}

export async function getPlace(placeId: string) {
  const [latitude, longitude] = placeId.split(',').map(Number);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Saved place coordinates are unavailable.');
  const url = new URL('https://photon.komoot.io/reverse');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('lang', 'en');
  const response = await fetch(url.toString(), { headers: { Accept: 'application/geo+json', 'User-Agent': 'SafeSphere/1.0' } });
  if (!response.ok) return { name: 'Saved destination', address: '', latitude, longitude };
  const data = await response.json() as { features?: PhotonFeature[] };
  return destinationFromFeature(data.features?.[0] ?? {}) ?? { name: 'Saved destination', address: '', latitude, longitude };
}

export async function getDrivingRoute(origin: { latitude: number; longitude: number }, destination: MapDestination) {
  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`, { headers: { 'User-Agent': 'SafeSphere/1.0' } });
  if (!response.ok) throw new Error('Road routing is temporarily unavailable. Try again shortly.');
  const data = await response.json() as { code?: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route) throw new Error('No drivable route was found for these locations.');
  return {
    coordinates: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
    distanceMeters: route.distance,
    durationSeconds: route.duration,
  } satisfies DrivingRoute;
}
