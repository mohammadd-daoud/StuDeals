import { Linking, Platform } from 'react-native';

/**
 * Geo helpers: parsing admin-entered locations and opening the device's map app.
 *
 * Deliberately API-free. Turning an address into coordinates via Google's
 * Geocoding API is a *billed* call, so instead the admin pastes a coordinate
 * pair or a Google Maps link and we parse it locally. Opening directions uses
 * the OS map app through a URL scheme — also free, and it needs no API key.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Beirut — the default map centre before any business has coordinates. */
export const BEIRUT: Coordinates = { latitude: 33.8938, longitude: 35.5018 };

/** The `!3d<lat>!4d<lng>` pair in a Google "place" URL — the actual pin. */
const PLACE_PIN = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/;
/** `?q=`, `?query=`, `?destination=`, `?daddr=` — an explicit target. */
const QUERY_PARAM =
  /[?&](?:q|query|destination|daddr)=(?:loc:)?(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i;
/** `@<lat>,<lng>,<zoom>z` — the camera centre; a decent last resort. */
const AT_CENTRE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/;
/** A bare "33.8938, 35.5018" pair, comma- or space-separated. */
const BARE_PAIR = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

function toCoordinates(match: RegExpMatchArray | null): Coordinates | null {
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  // Null Island is always a parsing accident, never a real shop.
  if (latitude === 0 && longitude === 0) return null;

  return { latitude, longitude };
}

/**
 * Shortened Google Maps links (`maps.app.goo.gl/…`) carry no coordinates — the
 * target only exists behind a redirect, so the admin has to open it first.
 */
export function isShortMapsLink(input: string): boolean {
  return /(?:maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(input);
}

/**
 * Extract coordinates from a pasted coordinate pair or Google Maps URL.
 * Returns `null` when nothing usable is present.
 */
export function parseCoordinates(input: string): Coordinates | null {
  const text = input.trim();
  if (!text) return null;

  const isUrl = /https?:\/\//i.test(text) || text.includes('/maps');

  if (isUrl) {
    // Ordered by trustworthiness: the dropped pin beats the query, which beats
    // the viewport centre.
    return (
      toCoordinates(text.match(PLACE_PIN)) ??
      toCoordinates(text.match(QUERY_PARAM)) ??
      toCoordinates(text.match(AT_CENTRE))
    );
  }

  return toCoordinates(text.match(BARE_PAIR));
}

/** A map viewport. Structurally compatible with react-native-maps' `Region`. */
export interface Region extends Coordinates {
  latitudeDelta: number;
  longitudeDelta: number;
}

/** Roughly 2km — stops a single pin from opening at maximum zoom. */
const MIN_DELTA = 0.02;

/**
 * The viewport that frames every given point, with headroom around the edges
 * so pins never sit flush against the screen border.
 */
export function regionForCoordinates(
  points: Coordinates[],
  fallback: Coordinates = BEIRUT,
): Region {
  const first = points[0];
  if (!first) return { ...fallback, latitudeDelta: 0.08, longitudeDelta: 0.08 };

  let minLat = first.latitude;
  let maxLat = first.latitude;
  let minLng = first.longitude;
  let maxLng = first.longitude;

  for (const point of points) {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  }

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.5, MIN_DELTA),
    longitudeDelta: Math.max((maxLng - minLng) * 1.5, MIN_DELTA),
  };
}

/** Render coordinates back into the form's "lat, lng" input format. */
export function formatCoordinates(coords: Coordinates): string {
  return `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
}

/**
 * True when a record has a usable pin. Generic so `array.filter(hasCoordinates)`
 * narrows the element type rather than collapsing it to a bare coordinate pair.
 */
export function hasCoordinates<T extends { latitude: number | null; longitude: number | null }>(
  value: T,
): value is T & Coordinates {
  return typeof value.latitude === 'number' && typeof value.longitude === 'number';
}

/**
 * A directions deep link for the current platform. Apple Maps on iOS (always
 * installed, no key), Google Maps elsewhere. Both are free to open.
 */
export function directionsUrl(
  coords: Coordinates,
  label?: string | null,
  platform: string = Platform.OS,
): string {
  const { latitude, longitude } = coords;

  if (platform === 'ios') {
    const name = label ? `&q=${encodeURIComponent(label)}` : '';
    return `http://maps.apple.com/?daddr=${latitude},${longitude}${name}`;
  }

  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

/** Open the device map app with directions to a business. */
export async function openDirections(coords: Coordinates, label?: string | null): Promise<boolean> {
  try {
    await Linking.openURL(directionsUrl(coords, label));
    return true;
  } catch {
    try {
      // Web Google Maps works even with no map app installed.
      await Linking.openURL(directionsUrl(coords, label, 'web'));
      return true;
    } catch {
      return false;
    }
  }
}
