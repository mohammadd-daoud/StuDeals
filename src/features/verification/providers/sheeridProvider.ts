import { env } from '@/config/env';
import { EDGE_FUNCTIONS } from '@/constants';
import { supabase } from '@/lib/supabase';
import { mapVerification } from '@/services/mappers';
import type { Tables } from '@/types/database.types';
import type { StudentVerification } from '@/types/models';
import { AppError } from '@/utils/errors';
import { err, tryCatch, type Result } from '@/utils/result';

import type { VerificationProviderAdapter, VerificationSubmission } from './types';

interface VerifyStudentResponse {
  verification: Tables<'student_verifications'>;
}

/**
 * SheerID provider. The client never holds the SheerID secret — it invokes the
 * `verify-student` Edge Function (which holds the key as a Supabase secret),
 * and the function persists the resulting verification row server-side.
 */
export const sheeridProvider: VerificationProviderAdapter = {
  id: 'sheerid',
  available: Boolean(env.EXPO_PUBLIC_SHEERID_PROGRAM_ID),
  submissionKind: 'sheerid',

  async submit(submission: VerificationSubmission): Promise<Result<StudentVerification>> {
    if (submission.kind !== 'sheerid') {
      return err(new AppError('This provider expects SheerID details.', 'validation'));
    }
    return tryCatch(async () => {
      const { data, error } = await supabase.functions.invoke<VerifyStudentResponse>(
        EDGE_FUNCTIONS.verifyStudent,
        {
          body: {
            programId: env.EXPO_PUBLIC_SHEERID_PROGRAM_ID,
            firstName: submission.firstName,
            lastName: submission.lastName,
            email: submission.email,
            birthDate: submission.birthDate,
            organizationId: submission.organizationId,
            organizationName: submission.organizationName,
          },
        },
      );
      if (error) throw new AppError(error.message, 'unknown', error);
      if (!data?.verification)
        throw new AppError('Verification service returned no result.', 'unknown');
      return mapVerification(data.verification);
    }, 'Verification could not be completed.');
  },
};
