// These tests run in the Node environment (see jest.config.js), so the RN
// surface geo.ts touches is stubbed rather than loaded for real.
jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Linking: { openURL: jest.fn() },
}));

import { Linking } from 'react-native';

import {
  BEIRUT,
  directionsUrl,
  formatCoordinates,
  hasCoordinates,
  isShortMapsLink,
  openDirections,
  parseCoordinates,
  regionForCoordinates,
} from '../geo';

const openURL = Linking.openURL as jest.MockedFunction<typeof Linking.openURL>;

describe('parseCoordinates', () => {
  it('parses a comma-separated pair', () => {
    expect(parseCoordinates('33.8938, 35.5018')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
  });

  it('parses a pair with no space and a space-separated pair', () => {
    expect(parseCoordinates('33.8938,35.5018')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
    expect(parseCoordinates('33.8938 35.5018')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
  });

  it('handles negative coordinates', () => {
    expect(parseCoordinates('-33.8688, -151.2093')).toEqual({
      latitude: -33.8688,
      longitude: -151.2093,
    });
  });

  it('prefers the dropped pin (!3d!4d) over the viewport centre in a place URL', () => {
    const url =
      'https://www.google.com/maps/place/Urbanista/@33.8000,35.4000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d33.8938!4d35.5018';
    expect(parseCoordinates(url)).toEqual({ latitude: 33.8938, longitude: 35.5018 });
  });

  it('parses a ?q= query link', () => {
    expect(parseCoordinates('https://maps.google.com/?q=33.8938,35.5018')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
  });

  it('parses a q=loc: query link', () => {
    expect(parseCoordinates('https://maps.google.com/?q=loc:33.8938,35.5018')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
  });

  it('falls back to the @ camera centre when there is no pin', () => {
    expect(parseCoordinates('https://www.google.com/maps/@33.8938,35.5018,15z')).toEqual({
      latitude: 33.8938,
      longitude: 35.5018,
    });
  });

  it('rejects out-of-range values', () => {
    expect(parseCoordinates('91, 35.5')).toBeNull();
    expect(parseCoordinates('33.8, 181')).toBeNull();
  });

  it('rejects Null Island, which is always a parsing accident', () => {
    expect(parseCoordinates('0, 0')).toBeNull();
  });

  it('rejects empty, junk, and coordinate-free URLs', () => {
    expect(parseCoordinates('')).toBeNull();
    expect(parseCoordinates('   ')).toBeNull();
    expect(parseCoordinates('Hamra Street, Beirut')).toBeNull();
    expect(parseCoordinates('https://www.google.com/maps/place/Urbanista')).toBeNull();
  });
});

describe('isShortMapsLink', () => {
  it('detects shortened links that hide their coordinates', () => {
    expect(isShortMapsLink('https://maps.app.goo.gl/aBcDeF123')).toBe(true);
    expect(isShortMapsLink('https://goo.gl/maps/aBcDeF123')).toBe(true);
  });

  it('does not flag full links or bare pairs', () => {
    expect(isShortMapsLink('https://www.google.com/maps/@33.8,35.5,15z')).toBe(false);
    expect(isShortMapsLink('33.8938, 35.5018')).toBe(false);
  });
});

describe('directionsUrl', () => {
  const coords = { latitude: 33.8938, longitude: 35.5018 };

  it('uses Apple Maps on iOS', () => {
    expect(directionsUrl(coords, 'Urbanista Café', 'ios')).toBe(
      'http://maps.apple.com/?daddr=33.8938,35.5018&q=Urbanista%20Caf%C3%A9',
    );
  });

  it('omits the label when there is none', () => {
    expect(directionsUrl(coords, null, 'ios')).toBe('http://maps.apple.com/?daddr=33.8938,35.5018');
  });

  it('uses Google Maps on Android and web', () => {
    const expected = 'https://www.google.com/maps/dir/?api=1&destination=33.8938,35.5018';
    expect(directionsUrl(coords, 'Urbanista', 'android')).toBe(expected);
    expect(directionsUrl(coords, 'Urbanista', 'web')).toBe(expected);
  });
});

describe('openDirections', () => {
  const coords = { latitude: 33.8938, longitude: 35.5018 };

  it('opens the platform URL', async () => {
    openURL.mockResolvedValueOnce(undefined as never);
    await expect(openDirections(coords, 'Urbanista')).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledWith(expect.stringContaining('maps.apple.com'));
  });

  it('falls back to web Google Maps when the map app link fails', async () => {
    openURL.mockRejectedValueOnce(new Error('no handler'));
    openURL.mockResolvedValueOnce(undefined as never);

    await expect(openDirections(coords, 'Urbanista')).resolves.toBe(true);
    expect(openURL).toHaveBeenLastCalledWith(expect.stringContaining('google.com/maps/dir'));
  });

  it('reports failure when nothing can open the link', async () => {
    openURL.mockRejectedValue(new Error('no handler'));
    await expect(openDirections(coords, 'Urbanista')).resolves.toBe(false);
  });
});

describe('regionForCoordinates', () => {
  it('falls back to Beirut when there are no pins', () => {
    const region = regionForCoordinates([]);
    expect(region.latitude).toBe(BEIRUT.latitude);
    expect(region.longitude).toBe(BEIRUT.longitude);
  });

  it('centres on a single pin without zooming to maximum', () => {
    const region = regionForCoordinates([{ latitude: 33.8938, longitude: 35.5018 }]);
    expect(region.latitude).toBeCloseTo(33.8938);
    expect(region.longitude).toBeCloseTo(35.5018);
    expect(region.latitudeDelta).toBeGreaterThanOrEqual(0.02);
  });

  it('frames every pin with headroom at the edges', () => {
    const region = regionForCoordinates([
      { latitude: 33.8, longitude: 35.4 },
      { latitude: 34.0, longitude: 35.6 },
    ]);
    expect(region.latitude).toBeCloseTo(33.9);
    expect(region.longitude).toBeCloseTo(35.5);
    // The span is padded beyond the raw 0.2 spread so pins clear the edges.
    expect(region.latitudeDelta).toBeGreaterThan(0.2);
    expect(region.longitudeDelta).toBeGreaterThan(0.2);
  });
});

describe('formatCoordinates / hasCoordinates', () => {
  it('formats back into the input format', () => {
    expect(formatCoordinates({ latitude: 33.8938, longitude: 35.5018 })).toBe(
      '33.893800, 35.501800',
    );
  });

  it('narrows businesses that have a pin', () => {
    expect(hasCoordinates({ latitude: 33.8, longitude: 35.5 })).toBe(true);
    expect(hasCoordinates({ latitude: null, longitude: 35.5 })).toBe(false);
    expect(hasCoordinates({ latitude: 33.8, longitude: null })).toBe(false);
  });
});
