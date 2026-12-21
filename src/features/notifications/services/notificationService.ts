import { supabase } from '@/lib/supabase';
import { mapNotification } from '@/services/mappers';
import type { AppNotification } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

export const notificationService = {
  async list(): Promise<Result<AppNotification[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapNotification);
    }, 'Could not load notifications.');
  },

  async unreadCount(): Promise<Result<number>> {
    return tryCatch(async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .is('read_at', null)
        .is('deleted_at', null);
      if (error) throw new AppError(error.message, 'unknown', error);
      return count ?? 0;
    }, 'Could not load unread count.');
  },

  async markAsRead(id: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .is('read_at', null);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not update notification.');
  },

  async markAllAsRead(): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .is('read_at', null)
        .is('deleted_at', null);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not update notifications.');
  },

  /** Register (or refresh) this device's Expo push token for the user. */
  async registerPushToken(
    userId: string,
    token: string,
    platform: 'ios' | 'android' | 'web',
  ): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('push_tokens')
        .upsert({ user_id: userId, token, platform }, { onConflict: 'token' });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not register for push notifications.');
  },
};
