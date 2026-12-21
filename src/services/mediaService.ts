import * as FileSystem from 'expo-file-system/legacy';

import { BUCKETS } from '@/constants';
import { getPublicUrl, imageExtension, uploadFile } from '@/services/storage';
import { AppError } from '@/utils/errors';
import { tryCatch, unwrap, type Result } from '@/utils/result';

const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Validate + upload an admin image to the public `media` bucket and return its
 * public URL. `folder` groups files, e.g. "businesses/logos" or "offers".
 * Storage RLS restricts writes to admins.
 */
export async function uploadMediaImage(folder: string, uri: string): Promise<Result<string>> {
  return tryCatch(async () => {
    const ext = imageExtension(uri);
    if (!ALLOWED_EXT.includes(ext)) {
      throw new AppError('Please choose a JPG, PNG, or WebP image.', 'validation');
    }

    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && typeof info.size === 'number' && info.size > MAX_BYTES) {
      throw new AppError('Image is too large. Please choose one under 5 MB.', 'validation');
    }

    const path = `${folder}/${Date.now()}.${ext}`;
    unwrap(
      await uploadFile({
        bucket: BUCKETS.media,
        path,
        uri,
        contentType: CONTENT_TYPES[ext] ?? 'image/jpeg',
      }),
    );
    return unwrap(getPublicUrl(BUCKETS.media, path));
  }, 'Could not upload the image.');
}
