import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';

interface DateFieldProps {
  label: string;
  /** ISO date string or null. */
  value: string | null;
  onChange: (iso: string | null) => void;
  error?: string;
  /** Quick "+N days" shortcut chips. */
  quickDays?: number[];
}

/** Parse a YYYY-MM-DD display value into an ISO string (end of that day, UTC). */
function toIso(display: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(display.trim());
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), 23, 59, 59));
  if (Number.isNaN(date.getTime())) return null;
  // Reject impossible dates (e.g. 2026-02-31 rolls over).
  if (date.getUTCMonth() !== Number(mo) - 1) return null;
  return date.toISOString();
}

function toDisplay(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function DateField({
  label,
  value,
  onChange,
  error,
  quickDays = [30, 60, 90],
}: DateFieldProps) {
  const theme = useTheme();
  const display = toDisplay(value);

  const handleText = (text: string) => {
    if (text.trim() === '') {
      onChange(null);
      return;
    }
    const iso = toIso(text);
    // Keep the raw text visible by storing null only when clearly invalid & complete.
    if (iso) onChange(iso);
    else if (text.length >= 10) onChange(null);
  };

  const addDays = (days: number) => {
    const base = new Date();
    base.setUTCHours(23, 59, 59, 0);
    base.setUTCDate(base.getUTCDate() + days);
    onChange(base.toISOString());
  };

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
            borderColor: error ? theme.colors.danger : 'transparent',
          },
        ]}
      >
        <TextInput
          defaultValue={display}
          onChangeText={handleText}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.colors.textMuted}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          maxLength={10}
          style={[styles.input, { color: theme.colors.text }]}
        />
      </View>

      <View style={styles.chips}>
        {quickDays.map((d) => (
          <Pressable
            key={d}
            onPress={() => addDays(d)}
            style={[
              styles.chip,
              { backgroundColor: theme.colors.tintBlue, borderRadius: theme.radius.full },
            ]}
          >
            <Text variant="label" weight="bold" color="primary">
              +{d}d
            </Text>
          </Pressable>
        ))}
        {value ? (
          <Pressable
            onPress={() => onChange(null)}
            style={[
              styles.chip,
              { backgroundColor: theme.colors.skeleton, borderRadius: theme.radius.full },
            ]}
          >
            <Text variant="label" weight="bold" muted>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text variant="label" color="danger" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, marginLeft: 2 },
  field: { borderWidth: 1.5, paddingHorizontal: 16, minHeight: 54, justifyContent: 'center' },
  input: { fontSize: 15, paddingVertical: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6 },
  error: { marginTop: 6, marginLeft: 2 },
});
