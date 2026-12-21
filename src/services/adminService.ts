import { supabase } from '@/lib/supabase';
import type { VerificationStatus } from '@/types/models';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

export interface PendingVerification {
  id: string;
  user_id: string;
  provider: string;
  document_url: string | null;
  status: string;
  review_notes: string | null;
  created_at: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  university_name: string | null;
}

export interface AdminRedemption {
  id: string;
  code: string;
  status: string;
  redeemed_at: string;
  expires_at: string | null;
  used_at: string | null;
  student_name: string | null;
  student_email: string | null;
  student_university: string | null;
  offer_title: string | null;
  business_name: string | null;
}

export interface AdminStats {
  studentsTotal: number;
  studentsVerified: number;
  studentsPending: number;
  businessesTotal: number;
  businessesActive: number;
  offersActive: number;
  offersExpired: number;
  redemptionsToday: number;
  redemptionsWeek: number;
  redemptionsTotal: number;
}

export const adminService = {
  async listPendingVerifications(): Promise<Result<PendingVerification[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('admin_list_pending_verifications');
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data as unknown as PendingVerification[] | null) ?? [];
    }, 'Could not load pending verifications.');
  },

  async reviewVerification(
    verificationId: string,
    status: VerificationStatus,
    notes?: string,
  ): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.rpc('admin_review_verification', {
        p_verification_id: verificationId,
        p_status: status,
        p_notes: notes ?? null,
      });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not submit review.');
  },

  async getDocumentSignedUrl(path: string): Promise<Result<string>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.storage
        .from('verification-docs')
        .createSignedUrl(path, 300);
      if (error) throw new AppError(error.message, 'unknown', error);
      return data.signedUrl;
    }, 'Could not load document.');
  },

  async listRedemptions(limit = 200): Promise<Result<AdminRedemption[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('admin_list_redemptions', { p_limit: limit });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data as unknown as AdminRedemption[] | null) ?? [];
    }, 'Could not load redemptions.');
  },

  async markRedemptionUsed(redemptionId: string): Promise<Result<void>> {
    return tryCatch(async () => {
      const { error } = await supabase.rpc('admin_mark_redemption_used', {
        p_redemption_id: redemptionId,
      });
      if (error) throw new AppError(error.message, 'unknown', error);
    }, 'Could not mark this redemption as used.');
  },

  async dashboardStats(): Promise<Result<AdminStats>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('admin_dashboard_stats');
      if (error) throw new AppError(error.message, 'unknown', error);
      return data as unknown as AdminStats;
    }, 'Could not load dashboard.');
  },
};
