import { BUCKETS } from '@/constants';
import { supabase } from '@/lib/supabase';
import { mapVerification } from '@/services/mappers';
import { createSignedUrl, imageExtension, uploadFile } from '@/services/storage';
import type { StudentVerification } from '@/types/models';
import { AppError } from '@/utils/errors';
import { err, ok, tryCatch, unwrap, type Result } from '@/utils/result';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  pdf: 'application/pdf',
};

export const verificationService = {
  /** All non-deleted verification attempts for the current user, newest first. */
  async list(): Promise<Result<StudentVerification[]>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw new AppError(error.message, 'unknown', error);
      return (data ?? []).map(mapVerification);
    }, 'Could not load your verifications.');
  },

  /** The most recent verification attempt, or null if none exists. */
  async getLatest(): Promise<Result<StudentVerification | null>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      return data ? mapVerification(data) : null;
    }, 'Could not load your verification status.');
  },

  async getById(id: string): Promise<Result<StudentVerification | null>> {
    return tryCatch(async () => {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('*')
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw new AppError(error.message, 'unknown', error);
      return data ? mapVerification(data) : null;
    }, 'Could not load this verification.');
  },

  /**
   * Upload a verification document to the private bucket and create a pending
   * verification row scoped to the user. The object path is owner-prefixed so
   * storage RLS authorises the write.
   */
  async createDocumentVerification(
    userId: string,
    imageUri: string,
  ): Promise<Result<StudentVerification>> {
    return tryCatch(async () => {
      const ext = imageExtension(imageUri);
      const path = `${userId}/${Date.now()}.${ext}`;
      const contentType = CONTENT_TYPES[ext] ?? 'application/octet-stream';

      unwrap(
        await uploadFile({ bucket: BUCKETS.verificationDocs, path, uri: imageUri, contentType }),
      );

      const { data, error } = await supabase
        .from('student_verifications')
        .insert({ user_id: userId, provider: 'document', document_url: path, status: 'pending' })
        .select('*')
        .single();
      if (error || !data) throw new AppError(error?.message ?? 'Insert failed', 'unknown', error);
      return mapVerification(data);
    }, 'Could not submit your verification.');
  },

  /** Signed URL to preview a previously uploaded document. */
  async getDocumentUrl(path: string): Promise<Result<string>> {
    return createSignedUrl(BUCKETS.verificationDocs, path);
  },

  /** Persist an externally-driven (SheerID) verification result. */
  async createExternalVerification(
    userId: string,
    externalId: string,
    status: StudentVerification['status'],
  ): Promise<Result<StudentVerification>> {
    const { data, error } = await supabase
      .from('student_verifications')
      .insert({ user_id: userId, provider: 'sheerid', external_id: externalId, status })
      .select('*')
      .single();
    if (error || !data) {
      return err(new AppError(error?.message ?? 'Insert failed', 'unknown', error));
    }
    return ok(mapVerification(data));
  },
};
