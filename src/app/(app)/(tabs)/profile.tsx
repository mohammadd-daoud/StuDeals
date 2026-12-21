import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { Card, ListRow, Loader, Screen, Text, type ColorToken } from '@/components/ui';
import { ProfileCard } from '@/components/ui/ProfileCard';
import { ROUTES } from '@/constants';
import { useAuth, useSignOut } from '@/features/auth';
import { useProfileSummary, useUploadAvatar } from '@/features/profile';
import { verificationStatusMeta } from '@/features/verification';
import { useTheme, useToast } from '@/providers';
import { useThemeStore, type ThemeMode } from '@/store';
import { getErrorMessage } from '@/utils/errors';

const THEME_CYCLE: ThemeMode[] = ['light', 'dark', 'system'];
const THEME_LABEL: Record<ThemeMode, string> = { light: 'Light', dark: 'Dark', system: 'System' };
const THEME_ICON: Record<ThemeMode, keyof typeof Ionicons.glyphMap> = {
  light: 'sunny-outline',
  dark: 'moon-outline',
  system: 'phone-portrait-outline',
};

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { email } = useAuth();
  const profile = useProfileSummary();
  const uploadAvatar = useUploadAvatar();
  const signOut = useSignOut();
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  if (profile.isLoading) return <Loader label="Loading profile..." />;
  if (profile.isError)
    return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const data = profile.data;
  const meta = verificationStatusMeta(data?.verificationStatus);

  const pickAndUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show({ message: 'Photo access is required.', variant: 'error' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      uploadAvatar.mutate(result.assets[0].uri, {
        onSuccess: () => toast.show({ message: 'Photo updated', variant: 'success' }),
        onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
      });
    }
  };

  const changeAvatar = () => {
    Alert.alert('Profile Photo', 'Would you like to change your profile picture?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Choose Photo', onPress: pickAndUpload },
    ]);
  };

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.xl, gap: theme.spacing.xl }}>
        <ProfileCard
          avatarUri={data?.avatarUrl}
          fullName={data?.fullName ?? 'Student'}
          email={email ?? null}
          university={data?.university ?? null}
          verificationLabel={meta.label}
          verificationTone={meta.tone}
          onAvatarPress={changeAvatar}
        />

        <View style={styles.stats}>
          <StatTile
            label="Saved"
            value={data?.savedCount ?? 0}
            tint={theme.colors.tintBlue}
            color="primary"
          />
          <StatTile
            label="Redeemed"
            value={data?.redemptionCount ?? 0}
            tint={theme.colors.tintSlate}
            color="text"
          />
          <StatTile
            label="Alerts"
            value={data?.unreadNotifications ?? 0}
            tint={theme.colors.tintGold}
            color="gold"
          />
        </View>

        {data?.role === 'admin' ? (
          <Card style={{ paddingHorizontal: theme.spacing.lg }}>
            <ListRow
              icon="shield-outline"
              label="Admin Panel"
              onPress={() => router.push(ROUTES.admin.index)}
            />
          </Card>
        ) : null}

        <Card style={{ paddingHorizontal: theme.spacing.lg }}>
          <ListRow
            icon="create-outline"
            label="Edit profile"
            onPress={() => router.push(ROUTES.profile.edit)}
          />
          <ListRow
            icon="shield-checkmark-outline"
            label="Verification"
            rightText={meta.label}
            onPress={() => router.push(ROUTES.verification.index)}
          />
          <ListRow
            icon="bookmark-outline"
            label="Saved offers"
            onPress={() => router.push(ROUTES.profile.saved)}
          />
          <ListRow
            icon="ticket-outline"
            label="My redemptions"
            onPress={() => router.push(ROUTES.profile.redemptions)}
          />
          <ListRow
            icon="options-outline"
            label="My interests"
            onPress={() => router.push(ROUTES.onboarding)}
          />
          <ListRow
            icon="settings-outline"
            label="Settings"
            onPress={() => router.push(ROUTES.profile.settings)}
          />
          <ListRow
            icon="document-text-outline"
            label="Legal & guidelines"
            onPress={() => router.push(ROUTES.legal.index)}
          />
          <ListRow
            icon={THEME_ICON[themeMode]}
            label="Appearance"
            rightText={THEME_LABEL[themeMode]}
            showChevron={false}
            onPress={() => {
              const next = THEME_CYCLE[(THEME_CYCLE.indexOf(themeMode) + 1) % THEME_CYCLE.length]!;
              setThemeMode(next);
            }}
          />
        </Card>

        <Card style={{ paddingHorizontal: theme.spacing.lg }}>
          <ListRow
            icon="log-out-outline"
            label={signOut.isPending ? 'Signing out...' : 'Sign out'}
            destructive
            showChevron={false}
            onPress={() =>
              signOut.mutate(undefined, {
                onError: (error) =>
                  toast.show({ message: getErrorMessage(error), variant: 'error' }),
              })
            }
          />
        </Card>
      </View>
    </Screen>
  );
}

function StatTile({
  label,
  value,
  tint,
  color,
}: {
  label: string;
  value: number;
  tint: string;
  color: ColorToken;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.statTile, { backgroundColor: tint, borderRadius: theme.radius.lg }]}>
      <Text variant="heading" weight="bold" color={color}>
        {value}
      </Text>
      <Text variant="label" color="textSecondary">
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
  statTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    gap: 2,
  },
});
