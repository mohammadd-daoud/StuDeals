import type { StudentVerification, VerificationProvider as ProviderId } from '@/types/models';
import type { Result } from '@/utils/result';

/** Submission payload when verifying via uploaded document. */
export interface DocumentSubmission {
  kind: 'document';
  userId: string;
  imageUri: string;
}

/** Submission payload when verifying via the SheerID API (server-driven). */
export interface SheerIdSubmission {
  kind: 'sheerid';
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string; // YYYY-MM-DD
  organizationId: string;
  organizationName: string;
}

export type VerificationSubmission = DocumentSubmission | SheerIdSubmission;

/**
 * Swappable verification strategy. Each provider knows how to turn a
 * submission into a persisted `StudentVerification`. The active provider is
 * chosen by configuration, keeping the UI and hooks provider-agnostic.
 */
export interface VerificationProviderAdapter {
  readonly id: ProviderId;
  /** Whether this provider is configured and usable in the current build. */
  readonly available: boolean;
  /** The submission shape the provider's UI must collect. */
  readonly submissionKind: VerificationSubmission['kind'];
  submit(submission: VerificationSubmission): Promise<Result<StudentVerification>>;
}
