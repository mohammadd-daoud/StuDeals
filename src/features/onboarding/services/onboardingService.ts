import { supabase } from '@/lib/supabase';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

/**
 * Bump this whenever the legal documents change materially. Acceptance is
 * stored against the version, so an old signature never silently covers new
 * terms — that is the part that makes the record defensible.
 */
export const TERMS_VERSION = '2026-08-24';

export const onboardingService = {
  /** Replace the user's category preferences and mark onboarding complete. */
  async savePreferences(categoryIds: string[]): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.rpc('save_onboarding_preferences', {
        p_category_ids: categoryIds,
      });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not save your preferences.');
  },

  /** Record that the user accepted the current terms. */
  async acceptTerms(version: string = TERMS_VERSION): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.rpc('accept_terms', { p_version: version });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not record your acceptance.');
  },
};
