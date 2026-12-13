export type DemoDestination = {
  id: string;
  placeId?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

// Offline destination catalog for the Partner 2 demo. Search is intentionally
// local until the project chooses and configures a geocoding provider.
export const DEMO_DESTINATIONS: DemoDestination[] = [
  { id: 'packages-mall', name: 'Packages Mall', address: 'Walton Road, Lahore', latitude: 31.4712, longitude: 74.356 },
  { id: 'liberty-market', name: 'Liberty Market', address: 'Gulberg III, Lahore', latitude: 31.5113, longitude: 74.345 },
  { id: 'model-town', name: 'Model Town', address: 'Model Town, Lahore', latitude: 31.481, longitude: 74.3256 },
];

export function findDemoDestination(value: string) {
  const query = value.trim().toLocaleLowerCase();
  return DEMO_DESTINATIONS.find((place) => place.id === query || place.name.toLocaleLowerCase() === query || `${place.name}, lahore`.toLocaleLowerCase() === query)
    ?? DEMO_DESTINATIONS[0];
}
