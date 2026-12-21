import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Loader, Screen, Text } from '@/components/ui';
import { env } from '@/config/env';
import { ROUTES } from '@/constants';
import {
  BusinessMarker,
  BusinessPreviewCard,
  darkMapStyle,
  lightMapStyle,
  useBusinessOffers,
  useMapPins,
  type PinnedBusiness,
} from '@/features/map';
import { CategoryChips, SearchBar, useCategories } from '@/features/offers';
import { useTheme } from '@/providers';
import { openDirections, regionForCoordinates } from '@/utils/geo';

/**
 * Android renders with the Google Maps SDK, which needs an API key baked into
 * the manifest. iOS uses Apple Maps and needs none — so only Android can end up
 * unconfigured, and it deserves a real explanation instead of a grey rectangle.
 */
const MAPS_CONFIGURED =
  Platform.OS !== 'android' || (env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY ?? '').length > 0;

export default function MapScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const { pins: allPins, isLoading, isError, error, refetch } = useMapPins();
  const categories = useCategories();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  /**
   * Filtering happens on the client: every pin is already loaded (the map has
   * no pagination), so a round-trip per keystroke would be pure latency.
   */
  const pins = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allPins.filter((pin) => {
      if (categoryId && pin.categoryId !== categoryId) return false;
      if (!term) return true;
      return (
        pin.name.toLowerCase().includes(term) || (pin.address ?? '').toLowerCase().includes(term)
      );
    });
  }, [allPins, search, categoryId]);
  // Mirrors `selectedId` so `onSelect` can read the current pin without taking
  // it as a dependency — that would rebuild the callback and defeat the
  // markers' memoisation on every selection change.
  const selectedIdRef = useRef<string | null>(null);

  const selected = useMemo<PinnedBusiness | null>(
    () => pins.find((pin) => pin.id === selectedId) ?? null,
    [pins, selectedId],
  );
  const offers = useBusinessOffers(selectedId);

  const initialRegion = useMemo(() => regionForCoordinates(pins), [pins]);

  // Frame every pin once they arrive. `fitToCoordinates` is a no-op before the
  // map has laid out, hence the short delay.
  useEffect(() => {
    if (pins.length === 0) return;
    const id = setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        pins.map((pin) => ({ latitude: pin.latitude, longitude: pin.longitude })),
        {
          // Generous top inset so pins clear the search + category panel.
          edgePadding: { top: 210, right: 60, bottom: 220, left: 60 },
          animated: true,
        },
      );
    }, 400);
    return () => clearTimeout(id);
  }, [pins]);

  const clearSelection = useCallback(() => {
    selectedIdRef.current = null;
    setSelectedId(null);
  }, []);

  const onSelect = useCallback((business: PinnedBusiness) => {
    // Tapping the pin that is already open jumps straight to directions, so
    // getting there never costs more than two taps.
    if (selectedIdRef.current === business.id) {
      void openDirections(business, business.name);
      return;
    }

    selectedIdRef.current = business.id;
    setSelectedId(business.id);
    mapRef.current?.animateCamera(
      { center: { latitude: business.latitude, longitude: business.longitude } },
      { duration: 320 },
    );
  }, []);

  const onOfferPress = useCallback(
    (offerId: string) => router.push(ROUTES.offers.detail(offerId)),
    [router],
  );

  if (!MAPS_CONFIGURED) {
    return (
      <Screen>
        <EmptyState
          icon="map-outline"
          title="Map not configured"
          description="Add EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY to your .env and rebuild the app. See .env.example for the steps."
        />
      </Screen>
    );
  }

  if (isLoading) {
    return (
      <Screen>
        <Loader label="Loading the map…" />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={() => refetch()} />
      </Screen>
    );
  }

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        // Google on Android; Apple Maps on iOS, which is free and needs no key.
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        customMapStyle={theme.scheme === 'dark' ? darkMapStyle : lightMapStyle}
        userInterfaceStyle={theme.scheme === 'dark' ? 'dark' : 'light'}
        onPress={(event) => {
          // On Android a marker tap ALSO fires the map's onPress, flagged as
          // 'marker-press'. Without this guard the map would deselect the pin
          // the instant the marker selected it, and the card would never show.
          if (event.nativeEvent.action === 'marker-press') return;
          clearSelection();
        }}
        showsPointsOfInterests={false}
        showsCompass={false}
        toolbarEnabled={false}
        loadingEnabled
        loadingBackgroundColor={theme.colors.background}
        loadingIndicatorColor={theme.colors.primary}
      >
        {pins.map((pin) => (
          <BusinessMarker
            key={pin.id}
            business={pin}
            selected={pin.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </MapView>

      {/* Search + category controls float above the map. `box-none` keeps the
          map draggable everywhere the panel itself isn't. */}
      <View style={[styles.controls, { top: insets.top + 10 }]} pointerEvents="box-none">
        <View
          style={[
            styles.panel,
            {
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.lg,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search businesses…" />
          {categories.data && categories.data.length > 0 ? (
            <CategoryChips
              categories={categories.data}
              selectedId={categoryId}
              onSelect={setCategoryId}
            />
          ) : null}
        </View>

        {allPins.length > 0 ? (
          <View
            style={[
              styles.countChip,
              { backgroundColor: theme.colors.surface, borderRadius: theme.radius.full },
            ]}
          >
            <Ionicons name="location" size={14} color={theme.colors.primary} />
            <Text variant="label" weight="bold">
              {pins.length === 1 ? '1 place' : `${pins.length} places`}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Nothing on the map at all — distinct from "your filters matched
          nothing", which must leave the controls reachable. */}
      {allPins.length === 0 ? (
        <View style={[styles.noPins, { backgroundColor: theme.colors.background }]}>
          <EmptyState
            icon="location-outline"
            title="No places on the map yet"
            description="Businesses appear here once an admin adds their location."
          />
        </View>
      ) : pins.length === 0 && !selected ? (
        <View
          style={[
            styles.noMatches,
            { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={theme.colors.textMuted} />
          <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
            No businesses match that search.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSearch('');
              setCategoryId(null);
            }}
          >
            <Text variant="caption" weight="bold" color="primary">
              Clear
            </Text>
          </Pressable>
        </View>
      ) : null}

      {selected ? (
        <BusinessPreviewCard
          business={selected}
          offers={offers.data ?? []}
          loadingOffers={offers.isLoading}
          onClose={clearSelection}
          onOfferPress={onOfferPress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  controls: { position: 'absolute', left: 12, right: 12, gap: 8 },
  panel: {
    padding: 10,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#1A1E26',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  countChip: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#1A1E26',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  noMatches: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#1A1E26',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  // RN 0.88 dropped StyleSheet.absoluteFillObject, so the edges are spelled out.
  noPins: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.97,
  },
});
