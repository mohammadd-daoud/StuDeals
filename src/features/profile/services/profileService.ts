import { BUCKETS } from '@/constants';
import { supabase } from '@/lib/supabase';
import { mapProfile, mapProfileSummary } from '@/services/mappers';
import { getPublicUrl, imageExtension, uploadFile } from '@/services/storage';
import type { TablesInsert } from '@/types/database.types';
import type { Profile, ProfileSummary } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, unwrap, type Result } from '@/utils/result';

interface ProfileUpdate {
  fullName?: string | null;
  avatarUrl?: string | null;
  university?: string | null;
}

export const profileService = {
  /** Aggregated profile (with counts) from the get_user_profile() RPC. */
  async getSummary(): Promise<Result<ProfileSummary>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('get_user_profile');
      if (error) throw new AppError(error.message, 'unknown', error);
      return mapProfileSummary(data);
    }, 'Could not load your profile.');
  },

  async update(userId: string, update: ProfileUpdate): Promise<Result<Profile>> {
    return tryCatch(async () => {
      const payload: TablesInsert<'profiles'> = { id: userId };
      if (update.fullName !== undefined) payload.full_name = update.fullName;
      if (update.avatarUrl !== undefined) payload.avatar_url = update.avatarUrl;
      if (update.university !== undefined) payload.university_name = update.university;

      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();
      if (error || !data) throw new AppError(error?.message ?? 'Update failed', 'unknown', error);
      return mapProfile(data);
    }, 'Could not update your profile.');
  },

  /**
   * Upload a new avatar to the public bucket and persist its URL on the profile.
   * The object path is owner-prefixed so storage RLS authorises the write.
   */
  async uploadAvatar(userId: string, imageUri: string): Promise<Result<Profile>> {
    return tryCatch(async () => {
      const ext = imageExtension(imageUri);
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      unwrap(
        await uploadFile({
          bucket: BUCKETS.avatars,
          path,
          uri: imageUri,
          contentType: ext === 'png' ? 'image/png' : 'image/jpeg',
        }),
      );
      const publicUrl = unwrap(getPublicUrl(BUCKETS.avatars, path));
      return unwrap(await profileService.update(userId, { avatarUrl: publicUrl }));
    }, 'Could not update your photo.');
  },
};
