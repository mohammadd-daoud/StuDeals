import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { ROUTES } from '@/constants';

import { useRealtimeNotifications } from '../hooks/useNotifications';
import { usePushRegistration } from '../hooks/usePushRegistration';

/**
 * Headless component (mounted in the authenticated layout) that wires realtime
 * notification updates, push-token registration, and deep-linking from a tapped
 * push notification.
 */
export function NotificationsBridge() {
  const router = useRouter();
  useRealtimeNotifications();
  usePushRegistration();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown>;
      if (typeof data.offerId === 'string') {
        router.push(ROUTES.offers.detail(data.offerId));
      } else if (data.redemptionId) {
        router.push(ROUTES.profile.redemptions);
      } else {
        router.push(ROUTES.tabs.notifications);
      }
    });
    return () => subscription.remove();
  }, [router]);

  return null;
}
