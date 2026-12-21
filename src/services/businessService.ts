import { supabase } from '@/lib/supabase';
import { mapBusiness } from '@/services/mappers';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';
import type { Business } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

export interface BusinessInput {
  name: string;
  description?: string | null;
  categoryId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  instagram?: string | null;
  website?: string | null;
  active?: boolean;
}

/** Escape PostgREST ilike wildcards in user-supplied search text. */
function sanitize(term: string): string {
  return term.trim().replace(/[%_,()]/g, ' ');
}

export const businessService = {
  /** Active, non-deleted businesses for student browsing (RLS also enforces this). */
  async listActive(): Promise<Result<Business[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('active', true)
        .is('deleted_at', null)
        .order('name', { ascending: true });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapBusiness);
    }, 'Could not load businesses.');
  },

  /**
   * Businesses that can be pinned on the map: active, not deleted, and with
   * both coordinates set. Filtering server-side keeps the payload small — the
   * map renders every pin at once, with no pagination.
   */
  async listMapPins(): Promise<Result<Business[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('active', true)
        .is('deleted_at', null)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .order('name', { ascending: true });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapBusiness);
    }, 'Could not load the map.');
  },

  async getById(id: string): Promise<Result<Business | null>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      return data ? mapBusiness(data) : null;
    }, 'Could not load this business.');
  },

  /** All businesses (incl. inactive) for the admin panel, with optional filters. */
  async adminList(opts: {
    search?: string;
    categoryId?: string | null;
  }): Promise<Result<Business[]>> {
    return tryCatch(async () => {
      let query = supabase
        .from('businesses')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (opts.categoryId) query = query.eq('category_id', opts.categoryId);
      if (opts.search && opts.search.trim().length > 0) {
        query = query.ilike('name', `%${sanitize(opts.search)}%`);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapBusiness);
    }, 'Could not load businesses.');
  },

  /** Create or update a business (admin-only via RLS). */
  async upsert(input: BusinessInput, id?: string): Promise<Result<Business>> {
    return tryCatch(async () => {
      const payload: TablesInsert<'businesses'> | TablesUpdate<'businesses'> = {
        ...(id ? { id } : {}),
        name: input.name,
        description: input.description ?? null,
        category_id: input.categoryId ?? null,
        logo_url: input.logoUrl ?? null,
        cover_url: input.coverUrl ?? null,
        address: input.address ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        phone: input.phone ?? null,
        instagram: input.instagram ?? null,
        website: input.website ?? null,
        ...(input.active !== undefined ? { active: input.active } : {}),
      };

      const query = id
        ? supabase.from('businesses').update(payload).eq('id', id)
        : supabase.from('businesses').insert(payload as TablesInsert<'businesses'>);

      const { data, error } = await query.select('*').single();
      if (error || !data) throw new AppError(error?.message ?? 'Save failed', 'unknown', error);
      return mapBusiness(data);
    }, 'Could not save the business.');
  },

  /** Toggle active/inactive without deleting. */
  async setActive(id: string, active: boolean): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.from('businesses').update({ active }).eq('id', id);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not update the business.');
  },

  /** Soft-delete a business (offers keep their business_id set null via FK). */
  async softDelete(id: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase
        .from('businesses')
        .update({ deleted_at: new Date().toISOString(), active: false })
        .eq('id', id);
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not delete the business.');
  },
};
