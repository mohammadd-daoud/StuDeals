import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';

import { supabase } from '@/lib/supabase';
import { AppError } from '@/utils/errors';
import { ok, tryCatch, type Result } from '@/utils/result';

interface UploadParams {
  bucket: string;
  /** Object path, e.g. "<userId>/avatar.jpg". First segment must be the owner. */
  path: string;
  /** Local file URI (from expo-image-picker). */
  uri: string;
  contentType?: string;
  upsert?: boolean;
}

/** Infer a sane content type and file extension from an image picker asset. */
export function imageExtension(uri: string, fallback = 'jpg'): string {
  const match = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(uri);
  return (match?.[1] ?? fallback).toLowerCase();
}

/**
 * Upload a local file to Supabase Storage. Reads the file as base64 and decodes
 * to an ArrayBuffer — the reliable cross-platform path in React Native, where
 * Blob/stream uploads can silently produce empty objects on Android.
 */
export async function uploadFile({
  bucket,
  path,
  uri,
  contentType = 'application/octet-stream',
  upsert = true,
}: UploadParams): Promise<Result<string>> {
  return tryCatch(async () => {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, decode(base64), { contentType, upsert });
    if (error) {
      throw new AppError(error.message, 'storage', error);
    }
    return path;
  }, 'Failed to upload file.');
}

/** Create a time-limited signed URL for a private object. */
export async function createSignedUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 60 * 60,
): Promise<Result<string>> {
  return tryCatch(async () => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data) {
      throw new AppError(error?.message ?? 'Could not create signed URL', 'storage', error);
    }
    return data.signedUrl;
  }, 'Failed to create signed URL.');
}

/** Public URL for an object in a public bucket (e.g. avatars). */
export function getPublicUrl(bucket: string, path: string): Result<string> {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return ok(data.publicUrl);
}
