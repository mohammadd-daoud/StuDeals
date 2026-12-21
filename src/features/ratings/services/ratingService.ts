import { supabase } from '@/lib/supabase';
import type { BusinessRating } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

function mapRating(json: unknown): BusinessRating {
  const record = (json ?? {}) as Record<string, unknown>;
  return {
    id: String(record.id ?? ''),
    businessId: String(record.businessId ?? ''),
    stars: Number(record.stars ?? 0),
    comment: (record.comment as string | null) ?? null,
    createdAt: String(record.createdAt ?? ''),
  };
}

export const ratingService = {
  /**
   * Submit or update this user's rating for a business.
   *
   * Goes through the `rate_business` RPC rather than a direct insert: the
   * function verifies server-side that the rater actually redeemed an offer
   * from this business, which a client-side check could never guarantee.
   */
  async rate(businessId: string, stars: number, comment?: string): Promise<Result<BusinessRating>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('rate_business', {
        p_business_id: businessId,
        p_stars: stars,
        p_comment: comment ?? null,
      });
      if (error) throw new AppError(error.message, 'unknown', error);
      return mapRating(data);
    }, 'Could not save your rating.');
  },

  /** This user's existing rating for a business, if they have left one. */
  async getMine(businessId: string): Promise<Result<BusinessRating | null>> {
    return tryCatch(async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) return null;

      const { data, error } = await supabase
        .from('business_ratings')
        .select('*')
        .eq('business_id', businessId)
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      if (!data) return null;

      return {
        id: data.id,
        businessId: data.business_id,
        stars: data.stars,
        comment: data.comment,
        createdAt: data.created_at,
      };
    }, 'Could not load your rating.');
  },
};
