import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';

const LEBANESE_UNIVERSITIES = [
  'American University of Beirut (AUB)',
  'Lebanese American University (LAU)',
  'Universite Saint-Joseph (USJ)',
  'Holy Spirit University of Kaslik (USEK)',
  'Balamand University',
  'Notre Dame University (NDU)',
  'Lebanese University (UL)',
  'Beirut Arab University (BAU)',
  'Haigazian University',
  'Lebanese International University (LIU)',
  'Antonine University (UA)',
  'Rafik Hariri University (RHU)',
  'Arts Sciences and Technology University (AUST)',
  'Islamic University of Lebanon (IUL)',
  'Middle East University (MEU)',
  'Global University',
  'City University',
  'Jinan University',
  'American University of Science and Technology (AUST)',
  'Arab Open University (AOU)',
  'Lebanese German University (LGU)',
  'Al Maaref University',
  'Phoenicia University',
  'Modern University for Business and Science (MUBS)',
] as const;

interface UniversityPickerProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  error?: string;
}

export function UniversityPicker({
  value,
  onChangeText,
  label = 'University',
  error,
}: UniversityPickerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return [...LEBANESE_UNIVERSITIES];
    const q = search.toLowerCase();
    return LEBANESE_UNIVERSITIES.filter((u) => u.toLowerCase().includes(q));
  }, [search]);

  const handleSelect = useCallback(
    (uni: string) => {
      onChangeText(uni);
      setOpen(false);
      setSearch('');
    },
    [onChangeText],
  );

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
          color={value ? 'text' : 'textMuted'}
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {value || 'Select your university'}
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
              Select University
            </Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </Pressable>
          </View>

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
              placeholder="Search universities..."
              placeholderTextColor={theme.colors.textMuted}
              autoFocus
              style={[styles.searchInput, { color: theme.colors.text }]}
            />
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const selected = item === value;
              return (
                <Pressable
                  onPress={() => handleSelect(item)}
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
                    {item}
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
                  No universities found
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
