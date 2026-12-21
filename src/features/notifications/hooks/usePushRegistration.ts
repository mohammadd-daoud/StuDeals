import { useEffect } from 'react';

import { useAuthStore, selectUserId } from '@/store/authStore';

import { currentPushPlatform, getExpoPushToken } from '../push';
import { notificationService } from '../services/notificationService';

/**
 * Once authenticated, obtain the device's Expo push token and persist it so the
 * `send-push` Edge Function can target this device. No-op when push isn't
 * available (Expo Go, simulator, denied permission, or no EAS project id).
 */
export function usePushRegistration() {
  const userId = useAuthStore(selectUserId);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    void (async () => {
      const token = await getExpoPushToken();
      if (!token || cancelled) return;
      await notificationService.registerPushToken(userId, token, currentPushPlatform());
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);
}
