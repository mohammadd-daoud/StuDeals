import type { StudentVerification } from '@/types/models';
import { AppError } from '@/utils/errors';
import { err, type Result } from '@/utils/result';

import { verificationService } from '../services/verificationService';

import type { VerificationProviderAdapter, VerificationSubmission } from './types';

/**
 * Default provider: the user uploads a student ID / enrolment document which is
 * stored privately and reviewed (manually via the dashboard, or by an admin in
 * the app). Always available — no third-party configuration needed.
 */
export const documentProvider: VerificationProviderAdapter = {
  id: 'document',
  available: true,
  submissionKind: 'document',

  async submit(submission: VerificationSubmission): Promise<Result<StudentVerification>> {
    if (submission.kind !== 'document') {
      return err(new AppError('This provider expects a document upload.', 'validation'));
    }
    return verificationService.createDocumentVerification(submission.userId, submission.imageUri);
  },
};
