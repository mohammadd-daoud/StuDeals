import Constants from 'expo-constants';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, ListRow, Screen, Text } from '@/components/ui';
import { useSignOut } from '@/features/auth';
import { useTheme, useToast } from '@/providers';
import { useThemeStore, type ThemeMode } from '@/store';
import { getErrorMessage } from '@/utils/errors';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const toast = useToast();
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const signOut = useSignOut();

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.xl }}>
        <View style={{ gap: theme.spacing.sm }}>
          <Text variant="label" muted weight="semibold">
            APPEARANCE
          </Text>
          <Card>
            <View style={styles.segment}>
              {THEME_OPTIONS.map((option) => {
                const active = option.value === mode;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setMode(option.value)}
                    style={[
                      styles.segmentItem,
                      {
                        backgroundColor: active ? theme.colors.primary : 'transparent',
                        borderRadius: theme.radius.sm,
                      },
                    ]}
                  >
                    <Text variant="caption" weight="semibold" color={active ? 'onPrimary' : 'text'}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <Text variant="label" muted weight="semibold">
            ABOUT
          </Text>
          <ListRow label="Version" rightText={version} showChevron={false} />
        </View>

        <ListRow
          icon="log-out-outline"
          label={signOut.isPending ? 'Signing out…' : 'Sign out'}
          destructive
          showChevron={false}
          onPress={() =>
            signOut.mutate(undefined, {
              onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
            })
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 6 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 10 },
});
