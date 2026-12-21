import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Screen, Text } from '@/components/ui';
import { queryKeys, ROUTES } from '@/constants';
import { useTheme } from '@/providers';
import { adminService } from '@/services/adminService';
import { unwrap } from '@/utils/result';

const SECTIONS = [
  {
    key: 'verification',
    title: 'Student Verification',
    subtitle: 'Review & approve submissions',
    icon: 'shield-checkmark' as const,
    tint: 'tintBlue' as const,
    fg: 'primary' as const,
    route: ROUTES.admin.review,
  },
  {
    key: 'businesses',
    title: 'Businesses',
    subtitle: 'Add & manage partner businesses',
    icon: 'storefront' as const,
    tint: 'tintSlate' as const,
    fg: 'text' as const,
    route: ROUTES.admin.businesses,
  },
  {
    key: 'offers',
    title: 'Offers',
    subtitle: 'Create & manage discounts',
    icon: 'pricetags' as const,
    tint: 'tintGold' as const,
    fg: 'gold' as const,
    route: ROUTES.admin.offers,
  },
  {
    key: 'redemptions',
    title: 'Redemptions',
    subtitle: 'History & manual confirmation',
    icon: 'ticket' as const,
    tint: 'tintBlue' as const,
    fg: 'primary' as const,
    route: ROUTES.admin.redemptions,
  },
];

export default function AdminHubScreen() {
  const theme = useTheme();
  const router = useRouter();

  const stats = useQuery({
    queryKey: queryKeys.admin.stats(),
    queryFn: async () => unwrap(await adminService.dashboardStats()),
  });

  const overview = stats.data;

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        {/* Overview tiles */}
        <View style={styles.statsGrid}>
          <StatTile
            label="Pending"
            value={overview?.studentsPending}
            tint={theme.colors.tintSlate}
            color="text"
          />
          <StatTile
            label="Businesses"
            value={overview?.businessesActive}
            tint={theme.colors.tintBlue}
            color="primary"
          />
          <StatTile
            label="Active offers"
            value={overview?.offersActive}
            tint={theme.colors.tintGold}
            color="gold"
          />
          <StatTile
            label="Redemptions"
            value={overview?.redemptionsTotal}
            tint={theme.colors.tintBlue}
            color="primary"
          />
        </View>

        {/* Sections */}
        <View style={{ gap: theme.spacing.md }}>
          {SECTIONS.map((s) => (
            <Card key={s.key} onPress={() => router.push(s.route)}>
              <View style={styles.row}>
                <View
                  style={[
                    styles.iconWrap,
                    { backgroundColor: theme.colors[s.tint], borderRadius: theme.radius.md },
                  ]}
                >
                  <Ionicons name={s.icon} size={22} color={theme.colors[s.fg]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="bold">
                    {s.title}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {s.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
              </View>
            </Card>
          ))}
        </View>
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
  value: number | undefined;
  tint: string;
  color: 'gold' | 'primary' | 'text';
}) {
  const theme = useTheme();
  return (
    <View style={[styles.statTile, { backgroundColor: tint, borderRadius: theme.radius.lg }]}>
      <Text variant="heading" weight="bold" color={color}>
        {value ?? '—'}
      </Text>
      <Text variant="label" color="textSecondary">
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statTile: {
    flexGrow: 1,
    flexBasis: '46%',
    alignItems: 'center',
    paddingVertical: 18,
    gap: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconWrap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
