import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectFieldProps {
  label?: string;
  placeholder?: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string | null) => void;
  error?: string;
  searchable?: boolean;
  /** Show a "None" clear option at the top. */
  clearable?: boolean;
}

/** Generic modal picker for a single value from a list (category, business, status). */
export function SelectField({
  label,
  placeholder = 'Select…',
  value,
  options,
  onChange,
  error,
  searchable = false,
  clearable = false,
}: SelectFieldProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedLabel = options.find((o) => o.value === value)?.label ?? '';

  const filtered = useMemo(() => {
    if (!searchable || !search.trim()) return options;
    const q = search.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search, searchable]);

  const pick = (v: string | null) => {
    onChange(v);
    setOpen(false);
    setSearch('');
  };

  return (
    <View>
      {label ? (
        <Text variant="caption" weight="semibold" color="textSecondary" style={styles.label}>
          {label}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: theme.colors.skeleton,
            borderRadius: theme.radius.md,
            borderColor: error ? theme.colors.danger : 'transparent',
          },
        ]}
      >
        <Text
          variant="body"
          color={selectedLabel ? 'text' : 'textMuted'}
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {selectedLabel || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={theme.colors.textMuted} />
      </Pressable>

      {error ? (
        <Text variant="label" color="danger" style={styles.error}>
          {error}
        </Text>
      ) : null}

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View
          style={[
            styles.modal,
            { backgroundColor: theme.colors.background, paddingTop: insets.top },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text variant="subtitle" weight="bold">
              {label ?? 'Select'}
            </Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </Pressable>
          </View>

          {searchable ? (
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md },
              ]}
            >
              <Ionicons name="search" size={18} color={theme.colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search…"
                placeholderTextColor={theme.colors.textMuted}
                autoFocus
                style={[styles.searchInput, { color: theme.colors.text }]}
              />
            </View>
          ) : null}

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            ListHeaderComponent={
              clearable ? (
                <Pressable onPress={() => pick(null)} style={styles.option}>
                  <Text variant="body" muted>
                    None
                  </Text>
                  {value === null ? (
                    <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                  ) : null}
                </Pressable>
              ) : undefined
            }
            renderItem={({ item }) => {
              const selected = item.value === value;
              return (
                <Pressable
                  onPress={() => pick(item.value)}
                  style={[
                    styles.option,
                    selected && { backgroundColor: theme.colors.primaryMuted },
                  ]}
                >
                  <Text
                    variant="body"
                    weight={selected ? 'semibold' : 'regular'}
                    color={selected ? 'primary' : 'text'}
                  >
                    {item.label}
                  </Text>
                  {selected ? (
                    <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                  ) : null}
                </Pressable>
              );
            }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text variant="body" muted>
                  No options
                </Text>
              </View>
            }
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, marginLeft: 2 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 16,
    minHeight: 54,
    gap: 8,
  },
  error: { marginTop: 6, marginLeft: 2 },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  empty: { padding: 40, alignItems: 'center' },
});
