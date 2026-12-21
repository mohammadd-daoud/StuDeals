import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';
import {
  formatCoordinates,
  isShortMapsLink,
  parseCoordinates,
  type Coordinates,
} from '@/utils/geo';

interface LocationFieldProps {
  label: string;
  latitude: number | null;
  longitude: number | null;
  onChange: (coords: Coordinates | null) => void;
}

/**
 * Map location entry for the admin panel.
 *
 * Accepts a pasted "lat, lng" pair or a Google Maps link and parses it on the
 * device. Deliberately avoids Google's Geocoding API — turning a written
 * address into coordinates is a *billed* call, and this costs nothing.
 */
export function LocationField({ label, latitude, longitude, onChange }: LocationFieldProps) {
  const theme = useTheme();
  const saved =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? formatCoordinates({ latitude, longitude })
      : '';

  const [text, setText] = useState(saved);
  const [hint, setHint] = useState<string | null>(null);

  // Adopt values arriving from the server on the edit screen's first load.
  useEffect(() => {
    if (saved) setText(saved);
  }, [saved]);

  const handleChange = (next: string) => {
    setText(next);

    if (next.trim() === '') {
      setHint(null);
      onChange(null);
      return;
    }

    const coords = parseCoordinates(next);
    if (coords) {
      setHint(null);
      onChange(coords);
      return;
    }

    onChange(null);
    setHint(
      isShortMapsLink(next)
        ? 'Short links hide their coordinates. Open it in Google Maps first, then copy the full link from the address bar.'
        : 'Not a location yet — paste "33.8938, 35.5018" or a full Google Maps link.',
    );
  };

  const parsed = parseCoordinates(text);

  return (
    <View>
      <Text variant="caption" weight="semibold" color="textSecondary" style={styles.label}>
        {label}
      </Text>

      <View
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.skeleton,
            borderRadius: theme.radius.md,
            borderColor: hint ? theme.colors.danger : 'transparent',
          },
        ]}
      >
        <TextInput
          value={text}
          onChangeText={handleChange}
          placeholder="33.8938, 35.5018 or a Google Maps link"
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          multiline
          style={[styles.input, { color: theme.colors.text }]}
        />
        {text.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear location"
            hitSlop={8}
            onPress={() => handleChange('')}
          >
            <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {parsed ? (
        <View style={styles.status}>
          <Ionicons name="location" size={14} color={theme.colors.success} />
          <Text variant="label" weight="semibold" color="success">
            Pinned at {formatCoordinates(parsed)}
          </Text>
        </View>
      ) : hint ? (
        <Text variant="label" color="danger" style={styles.helper}>
          {hint}
        </Text>
      ) : (
        <Text variant="label" muted style={styles.helper}>
          In Google Maps, long-press the shop → copy the coordinates that appear, or share the place
          and paste the full link. Leave empty to keep it off the map.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, marginLeft: 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    minHeight: 54,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginLeft: 2 },
  helper: { marginTop: 6, marginLeft: 2, lineHeight: 16 },
});
