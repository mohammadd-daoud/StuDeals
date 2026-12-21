import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useUnreadCount } from '@/features/notifications';
import { useTheme } from '@/providers';

type IoniconName = keyof typeof Ionicons.glyphMap;

function tabIcon(active: IoniconName, inactive: IoniconName) {
  return function TabIcon({
    color,
    size,
    focused,
  }: {
    color: ColorValue;
    size: number;
    focused: boolean;
  }) {
    // RN 0.88 widened ColorValue to include null and processed (numeric)
    // colours; Ionicons takes neither. The tab bar always hands down a string,
    // so drop the cases it cannot render rather than casting the whole prop.
    const iconColor = color == null || typeof color === 'number' ? undefined : color;
    return <Ionicons name={focused ? active : inactive} size={size} color={iconColor} />;
  };
}

export default function TabsLayout() {
  const theme = useTheme();
  const unread = useUnreadCount();
  const unreadCount = unread.data ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.scheme === 'light' ? 'transparent' : theme.colors.border,
          borderTopWidth: theme.scheme === 'light' ? 0 : 0.5,
          elevation: theme.scheme === 'light' ? 8 : 0,
          shadowColor: '#1A1E26',
          shadowOpacity: theme.scheme === 'light' ? 0.06 : 0,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -2 },
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: 'Home', tabBarIcon: tabIcon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="offers"
        options={{ title: 'Offers', tabBarIcon: tabIcon('pricetags', 'pricetags-outline') }}
      />
      {/* Centre slot — Map sits third of five. Saved now lives under Profile. */}
      <Tabs.Screen
        name="map"
        options={{ title: 'Map', tabBarIcon: tabIcon('map', 'map-outline') }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: tabIcon('notifications', 'notifications-outline'),
          tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: theme.colors.danger,
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '700',
            minWidth: 18,
            height: 18,
            lineHeight: 18,
          },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: tabIcon('person', 'person-outline') }}
      />
    </Tabs>
  );
}
