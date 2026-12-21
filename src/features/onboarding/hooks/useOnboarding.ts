import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { onboardingService, TERMS_VERSION } from '../services/onboardingService';

/** Save chosen categories, accept the current terms, and finish onboarding. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryIds: string[]) => {
      // Terms first: if preferences fail we would rather have consent on record
      // than a completed onboarding with no acceptance behind it.
      unwrap(await onboardingService.acceptTerms(TERMS_VERSION));
      unwrap(await onboardingService.savePreferences(categoryIds));
    },
    onSuccess: () => {
      // The profile carries onboardingCompletedAt, which gates the redirect.
      queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.offers.all });
    },
  });
}
