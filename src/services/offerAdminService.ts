import { supabase } from '@/lib/supabase';
import { mapOffer } from '@/services/mappers';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';
import type { Offer, OfferStatus } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

export interface AdminOfferRow extends Offer {
  businessName: string | null;
  redemptionCount: number;
}

export interface OfferInput {
  businessId: string | null;
  merchant: string;
  categoryId?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string;
  imageUrl?: string | null;
  terms?: string | null;
  status: OfferStatus;
  startsAt?: string | null;
  expiresAt?: string | null;
  redemptionLimit?: number | null;
}

export type AdminOfferFilter = 'all' | 'active' | 'inactive' | 'expired';

function sanitize(term: string): string {
  return term.trim().replace(/[%_,()]/g, ' ');
}

export const offerAdminService = {
  /** All offers (any status) with business name + redemption count, for admin. */
  async list(opts: {
    search?: string;
    categoryId?: string | null;
    filter?: AdminOfferFilter;
  }): Promise<Result<AdminOfferRow[]>> {
    return tryCatch(async () => {
      let query = supabase
        .from('offers')
        .select('*, business:businesses(name), redemptions(count)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (opts.categoryId) query = query.eq('category_id', opts.categoryId);
      if (opts.search && opts.search.trim().length > 0) {
        const term = sanitize(opts.search);
        query = query.or(`title.ilike.%${term}%,merchant.ilike.%${term}%`);
      }

      const nowIso = new Date().toISOString();
      if (opts.filter === 'active') {
        query = query.eq('status', 'active').or(`expires_at.is.null,expires_at.gt.${nowIso}`);
      } else if (opts.filter === 'inactive') {
        query = query.eq('status', 'draft');
      } else if (opts.filter === 'expired') {
        query = query.lte('expires_at', nowIso);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 'unknown', error);

      return (data ?? []).map((row) => {
        const business = row.business as { name: string } | null;
        const redemptions = row.redemptions as { count: number }[] | null;
        return {
          ...mapOffer(row),
          businessName: business?.name ?? null,
          redemptionCount: redemptions?.[0]?.count ?? 0,
        };
      });
    }, 'Could not load offers.');
  },

  async upsert(input: OfferInput, id?: string): Promise<Result<Offer>> {
    return tryCatch(async () => {
      const payload: TablesInsert<'offers'> | TablesUpdate<'offers'> = {
        ...(id ? { id } : {}),
        business_id: input.businessId,
        merchant: input.merchant,
        category_id: input.categoryId ?? null,
        title: input.title,
        subtitle: input.subtitle ?? null,
        description: input.description ?? '',
        image_url: input.imageUrl ?? null,
        terms: input.terms ?? null,
        status: input.status,
        starts_at: input.startsAt ?? null,
        expires_at: input.expiresAt ?? null,
        redemption_limit: input.redemptionLimit ?? null,
      };

      const query = id
        ? supabase.from('offers').update(payload).eq('id', id)
        : supabase.from('offers').insert(payload as TablesInsert<'offers'>);

      const { data, error } = await query.select('*').single();
      if (error || !data) throw new AppError(error?.message ?? 'Save failed', 'unknown', error);
      return mapOffer(data);
    }, 'Could not save the offer.');
  },

  /** Deactivate (hide from students) by setting status to draft, without deleting. */
  async setStatus(id: string, status: OfferStatus): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.from('offers').update({ status }).eq('id', id);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not update the offer.');
  },

  async softDelete(id: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('offers')
        .update({ deleted_at: new Date().toISOString(), status: 'draft' })
        .eq('id', id);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not delete the offer.');
  },
};
