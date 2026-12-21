import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { useAuthStore, selectUserId } from '@/store/authStore';
import { unwrap } from '@/utils/result';

import { profileService } from '../services/profileService';

/** Current user's profile with aggregated counts. */
export function useProfileSummary() {
  return useQuery({
    queryKey: queryKeys.profile.me(),
    queryFn: async () => unwrap(await profileService.getSummary()),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const userId = useAuthStore(selectUserId);

  return useMutation({
    mutationFn: async (update: {
      fullName?: string | null;
      avatarUrl?: string | null;
      university?: string | null;
    }) => {
      if (!userId) throw new Error('Not authenticated');
      return unwrap(await profileService.update(userId, update));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  const userId = useAuthStore(selectUserId);

  return useMutation({
    mutationFn: async (imageUri: string) => {
      if (!userId) throw new Error('Not authenticated');
      return unwrap(await profileService.uploadAvatar(userId, imageUri));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}
