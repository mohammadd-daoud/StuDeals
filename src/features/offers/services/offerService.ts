import { APP } from '@/constants';
import { supabase } from '@/lib/supabase';
import { mapCategory, mapOffer } from '@/services/mappers';
import type { Category, Offer } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

import type { OfferFilters, OfferPage } from '../types';

/**
 * Offer columns plus the parent business's cached rating, in one round trip.
 *
 * Joined rather than denormalised onto `offers`: the average already lives on
 * `businesses` (trigger-maintained), and copying it onto every offer would mean
 * a rating write fanning out across all of that business's offers, plus a
 * second copy to drift. This is one indexed lookup per page.
 */
const OFFER_SELECT = '*, business:businesses(rating_avg, rating_count)';

/** Escape PostgREST `ilike` wildcards in user-supplied search text. */
function sanitizeSearch(term: string): string {
  return term.trim().replace(/[%_,()]/g, ' ');
}

export const offerService = {
  /** Active, non-deleted categories ordered for display. */
  async listCategories(): Promise<Result<Category[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .is('deleted_at', null)
        .order('sort_order', { ascending: true });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapCategory);
    }, 'Could not load categories.');
  },

  /** A page of offers matching the filters, ordered newest first. */
  async listOffers(filters: OfferFilters, page: number): Promise<Result<OfferPage>> {
    return tryCatch(async () => {
      const pageSize = APP.pageSize;
      const from = page * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from('offers')
        .select(OFFER_SELECT)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (!filters.includeExpired) {
        // Active status AND not past its expiry (computed, so admin edits take
        // effect immediately without a cron job flipping status).
        query = query
          .eq('status', 'active')
          .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);
      } else {
        query = query.neq('status', 'draft');
      }
      if (filters.categoryId) {
        query = query.eq('category_id', filters.categoryId);
      }
      if (filters.search && filters.search.trim().length > 0) {
        const term = sanitizeSearch(filters.search);
        query = query.or(`title.ilike.%${term}%,merchant.ilike.%${term}%`);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 'unknown', error);

      const items = (data ?? []).map(mapOffer);
      return { items, page, hasNextPage: items.length === pageSize };
    }, 'Could not load offers.');
  },

  /**
   * The "For You" row.
   *
   * Preferred categories chosen during onboarding win outright — they are an
   * explicit statement of taste. Only when a user has picked none do we fall
   * back to inferring interest from recent redemption history.
   */
  async listRecommended(preferredCategoryIds: string[] = []): Promise<Result<Offer[]>> {
    return tryCatch(async () => {
      let categoryIds = preferredCategoryIds;

      if (categoryIds.length === 0) {
        const { data: redemptions, error: rErr } = await supabase
          .from('redemptions')
          .select('offer:offers(category_id)')
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(20);
        if (rErr) throw new AppError(rErr.message, 'unknown', rErr);

        categoryIds = [
          ...new Set(
            (redemptions ?? [])
              .map((r) => (r.offer as { category_id: string | null } | null)?.category_id)
              .filter((id): id is string => !!id),
          ),
        ];
      }

      let query = supabase
        .from('offers')
        .select(OFFER_SELECT)
        .eq('status', 'active')
        .is('deleted_at', null)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order('created_at', { ascending: false })
        .limit(4);

      if (categoryIds.length > 0) {
        query = query.in('category_id', categoryIds);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapOffer);
    }, 'Could not load recommendations.');
  },

  /** Best-effort analytics: record that the current user viewed an offer. */
  async recordView(offerId: string): Promise<void> {
    try {
      await supabase.rpc('record_offer_view', { p_offer_id: offerId });
    } catch {
      // Non-critical — never surface to the user.
    }
  },

  /** Live offers for one business — powers the map's pin preview card. */
  async listByBusiness(businessId: string, limit = 5): Promise<Result<Offer[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(OFFER_SELECT)
        .eq('business_id', businessId)
        .eq('status', 'active')
        .is('deleted_at', null)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapOffer);
    }, 'Could not load offers for this business.');
  },

  async getOffer(id: string): Promise<Result<Offer | null>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(OFFER_SELECT)
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      return data ? mapOffer(data) : null;
    }, 'Could not load this offer.');
  },

  /** Full offer objects the user has saved, newest save first. */
  async listSavedOffers(): Promise<Result<Offer[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('saved_offers')
        .select('offer:offers(*, business:businesses(rating_avg, rating_count))')
        .order('created_at', { ascending: false });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? [])
        .map((row) => row.offer)
        .filter(
          (offer): offer is NonNullable<typeof offer> =>
            offer !== null && offer.deleted_at === null,
        )
        .map(mapOffer);
    }, 'Could not load your saved offers.');
  },

  /** Just the saved offer ids, for cheap membership checks in lists. */
  async listSavedOfferIds(): Promise<Result<string[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.from('saved_offers').select('offer_id');
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map((row) => row.offer_id);
    }, 'Could not load saved offers.');
  },

  async saveOffer(userId: string, offerId: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('saved_offers')
        .upsert({ user_id: userId, offer_id: offerId }, { onConflict: 'user_id,offer_id' });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not save this offer.');
  },

  async unsaveOffer(userId: string, offerId: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('saved_offers')
        .delete()
        .eq('user_id', userId)
        .eq('offer_id', offerId);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not remove this offer.');
  },
};
