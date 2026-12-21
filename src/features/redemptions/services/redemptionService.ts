import { supabase } from '@/lib/supabase';
import { mapRedemption } from '@/services/mappers';
import type { Redemption, RedemptionWithOffer } from '@/types/models';
import { AppError, type AppErrorCode } from '@/utils/errors';
import { err, ok, tryCatch, type Result } from '@/utils/result';

/** Map the Postgres error raised by redeem_offer() to our taxonomy. */
function mapRpcError(code: string | undefined, message: string): AppError {
  let appCode: AppErrorCode = 'unknown';
  if (code === '28000') appCode = 'unauthorized';
  else if (code === 'P0002') appCode = 'not_found';
  else if (code === '23505') appCode = 'conflict';
  else if (code === 'P0001') {
    appCode = message.toLowerCase().includes('expired') ? 'expired' : 'conflict';
  }
  return new AppError(message, appCode);
}

export const redemptionService = {
  /**
   * Redeem an offer via the atomic `redeem_offer` RPC. The database enforces
   * active-status, expiry, per-user limits, and unique codes, so all guard
   * logic is server-side and race-safe.
   */
  async redeem(offerId: string): Promise<Result<Redemption>> {
    const { data, error } = await supabase.rpc('redeem_offer', { p_offer_id: offerId });
    if (error) {
      return err(mapRpcError(error.code, error.message));
    }
    if (!data) {
      return err(new AppError('Redemption failed. Please try again.', 'unknown'));
    }
    return ok(mapRedemption(data));
  },

  /** Redemption history joined with parent offer, newest first. */
  async list(): Promise<Result<RedemptionWithOffer[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('redemptions')
        .select('*, offer:offers(id, title, merchant, image_url)')
        .is('deleted_at', null)
        .order('redeemed_at', { ascending: false });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map((row) => ({
        ...mapRedemption(row),
        offer: row.offer
          ? {
              id: row.offer.id,
              title: row.offer.title,
              merchant: row.offer.merchant,
              imageUrl: row.offer.image_url,
            }
          : null,
      }));
    }, 'Could not load your redemptions.');
  },

  async getById(id: string): Promise<Result<RedemptionWithOffer | null>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('redemptions')
        .select('*, offer:offers(id, title, merchant, image_url)')
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      if (!data) return null;
      return {
        ...mapRedemption(data),
        offer: data.offer
          ? {
              id: data.offer.id,
              title: data.offer.title,
              merchant: data.offer.merchant,
              imageUrl: data.offer.image_url,
            }
          : null,
      };
    }, 'Could not load this redemption.');
  },
};
