import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { getVerificationProvider } from '../providers';
import type { VerificationSubmission } from '../providers/types';

/** The active verification provider (for rendering the right submission UI). */
export function useActiveVerificationProvider() {
  return useMemo(() => getVerificationProvider(), []);
}

/**
 * Submit a verification through the active provider, then refresh the status,
 * history, and profile (whose cached verification badge may change).
 */
export function useSubmitVerification() {
  const queryClient = useQueryClient();
  const provider = useActiveVerificationProvider();

  return useMutation({
    mutationFn: async (submission: VerificationSubmission) =>
      unwrap(await provider.submit(submission)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.verification.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}
