import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/providers';

interface StarRatingProps {
  /** Current value, 0–5. Fractional values render as half stars when readonly. */
  value: number;
  onChange?: (stars: number) => void;
  size?: number;
  /** Show the numeric score beside the stars. */
  showValue?: boolean;
  count?: number | null;
  /**
   * Render a single star plus the score instead of the full five. Five stars
   * plus a count does not fit beside an expiry chip on a feed card.
   */
  compact?: boolean;
}

/**
 * Star display and picker.
 *
 * Gold is the app's "positive" colour, so ratings need no new hue — they slot
 * straight into the existing palette.
 */
export function StarRating({
  value,
  onChange,
  size = 16,
  showValue = false,
  count = null,
  compact = false,
}: StarRatingProps) {
  const theme = useTheme();
  const interactive = !!onChange;

  if (compact) {
    return (
      <View style={styles.row}>
        <Ionicons name="star" size={size} color={theme.colors.gold} />
        <Text variant="label" weight="bold">
          {value.toFixed(1)}
        </Text>
        {typeof count === 'number' && count > 0 ? (
          <Text variant="label" color="textMuted">
            ({count})
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((star) => {
        // Only the picker snaps to whole stars; a displayed average of 4.5
        // should actually look like four and a half.
        const name =
          value >= star
            ? 'star'
            : !interactive && value >= star - 0.5
              ? 'star-half'
              : 'star-outline';

        const icon = (
          <Ionicons
            name={name}
            size={size}
            color={value >= star - 0.5 ? theme.colors.gold : theme.colors.textMuted}
          />
        );

        if (!interactive) return <View key={star}>{icon}</View>;

        return (
          <Pressable
            key={star}
            accessibilityRole="button"
            accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
            hitSlop={6}
            onPress={() => onChange(star)}
          >
            {icon}
          </Pressable>
        );
      })}

      {showValue && value > 0 ? (
        <Text variant="caption" weight="semibold" style={{ marginLeft: 4 }}>
          {value.toFixed(1)}
          {typeof count === 'number' && count > 0 ? (
            <Text variant="caption" color="textMuted">
              {` (${count})`}
            </Text>
          ) : null}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
