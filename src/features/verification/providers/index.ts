import { env } from '@/config/env';

import { documentProvider } from './documentProvider';
import { sheeridProvider } from './sheeridProvider';
import type { VerificationProviderAdapter } from './types';

const PROVIDERS: Record<string, VerificationProviderAdapter> = {
  document: documentProvider,
  sheerid: sheeridProvider,
};

/**
 * Resolve the active verification provider from configuration. Falls back to
 * the document provider if the configured one is not actually usable (e.g.
 * SheerID selected but no program id provisioned).
 */
export function getVerificationProvider(): VerificationProviderAdapter {
  const configured = PROVIDERS[env.EXPO_PUBLIC_VERIFICATION_PROVIDER] ?? documentProvider;
  return configured.available ? configured : documentProvider;
}

export type { VerificationProviderAdapter, VerificationSubmission } from './types';
