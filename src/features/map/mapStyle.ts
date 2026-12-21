import type { MapStyleElement } from 'react-native-maps';

/**
 * Google map styling, tuned to the "Midnight Campus" palette.
 *
 * Both variants switch off Google's own business POIs. That is the important
 * part: without it, Google's generic restaurant and shop pins compete with the
 * STUDEALS logo pins and the map reads as clutter instead of as our map.
 *
 * Android/Google only — iOS renders with Apple Maps, which takes
 * `userInterfaceStyle` instead of a style array.
 */

export const lightMapStyle: MapStyleElement[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#F7F8FA' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D6E9FC' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#E5E8ED' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#EFF1F4' }] },
];

export const darkMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#21262F' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8D96A5' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1A1E26' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#252B35' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2A303A' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#667085' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#363D4A' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#161A21' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#363D4A' }],
  },
];
