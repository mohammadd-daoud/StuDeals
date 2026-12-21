import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { verificationService } from '../services/verificationService';

/** The user's most recent verification attempt (drives the status badge). */
export function useLatestVerification() {
  return useQuery({
    queryKey: queryKeys.verification.latest(),
    queryFn: async () => unwrap(await verificationService.getLatest()),
  });
}

/** Full verification history, newest first. */
export function useVerificationHistory() {
  return useQuery({
    queryKey: queryKeys.verification.list(),
    queryFn: async () => unwrap(await verificationService.list()),
  });
}

export function useVerification(id: string) {
  return useQuery({
    queryKey: queryKeys.verification.detail(id),
    queryFn: async () => unwrap(await verificationService.getById(id)),
    enabled: id.length > 0,
  });
}

/** Resolve a signed preview URL for a stored verification document. */
export function useDocumentUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: [...queryKeys.verification.all, 'doc', path ?? ''],
    queryFn: async () => unwrap(await verificationService.getDocumentUrl(path as string)),
    enabled: Boolean(path),
    staleTime: 1000 * 60 * 30,
  });
}
