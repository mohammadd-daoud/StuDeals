import { memo, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Text } from '@/components/ui';
import { useTheme } from '@/providers';
import { initials } from '@/utils/format';

import type { PinnedBusiness } from '../types';

interface BusinessMarkerProps {
  business: PinnedBusiness;
  selected: boolean;
  onSelect: (business: PinnedBusiness) => void;
}

const SIZE = 46;
const SELECTED_SIZE = 56;

function BusinessMarkerBase({ business, selected, onSelect }: BusinessMarkerProps) {
  const theme = useTheme();
  const [loaded, setLoaded] = useState(!business.logoUrl);
  const [failed, setFailed] = useState(false);
  const [tracking, setTracking] = useState(true);

  /**
   * Android rasterises marker children into a bitmap and reuses it, so a pin
   * shows whatever existed at snapshot time — a blank disc if the logo had not
   * decoded yet.
   *
   * A fixed timer races the network and loses on a cold cache, and the marker's
   * off-screen view tree does not reliably dispatch the image's load event, so
   * `onLoadEnd` alone is not enough either. Keep redrawing until the logo is
   * confirmed loaded, with a hard cap so a hung request cannot track forever —
   * tracking re-snapshots every frame and is expensive with many pins.
   */
  useEffect(() => {
    setTracking(true);
    const id = setTimeout(() => setTracking(false), loaded ? 500 : 10000);
    return () => clearTimeout(id);
  }, [loaded, selected]);

  const size = selected ? SELECTED_SIZE : SIZE;
  const inner = size - 7;
  // The bubble is always white: logos are drawn for light backgrounds, and a
  // white disc reads clearly on both the light and the dark map style.
  const ring = selected ? theme.colors.gold : theme.colors.plate;

  return (
    <Marker
      coordinate={{ latitude: business.latitude, longitude: business.longitude }}
      onPress={() => onSelect(business)}
      tracksViewChanges={tracking}
      anchor={{ x: 0.5, y: 1 }}
      zIndex={selected ? 2 : 1}
      accessibilityLabel={business.name}
    >
      <View style={styles.pin}>
        <View
          style={[
            styles.bubble,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: ring,
            },
          ]}
        >
          {business.logoUrl && !failed ? (
            <Image
              // RN's Image, not expo-image: only the former reliably appears
              // inside an Android marker bitmap.
              source={{ uri: business.logoUrl }}
              style={{ width: inner, height: inner, borderRadius: inner / 2 }}
              resizeMode="cover"
              onLoadEnd={() => setLoaded(true)}
              // A broken logo must still leave a readable pin, never a blank disc.
              onError={() => {
                setFailed(true);
                setLoaded(true);
              }}
            />
          ) : (
            <Text weight="bold" style={{ color: '#1A1E26', fontSize: size * 0.34 }}>
              {initials(business.name) || '?'}
            </Text>
          )}
        </View>
        <View style={[styles.pointer, { borderTopColor: ring }]} />
      </View>
    </Marker>
  );
}

export const BusinessMarker = memo(BusinessMarkerBase);

const styles = StyleSheet.create({
  pin: { alignItems: 'center' },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    shadowColor: '#1A1E26',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  pointer: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderStyle: 'solid',
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
