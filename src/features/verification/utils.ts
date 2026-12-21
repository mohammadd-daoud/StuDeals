import type { BadgeTone } from '@/components/ui/Badge';
import type { VerificationStatus } from '@/types/models';

interface StatusMeta {
  label: string;
  tone: BadgeTone;
  description: string;
}

/** Presentation metadata for a verification status. */
export function verificationStatusMeta(status: VerificationStatus | null | undefined): StatusMeta {
  switch (status) {
    case 'approved':
      return {
        label: 'Verified',
        tone: 'success',
        description: 'Your student status is verified. Enjoy your offers!',
      };
    case 'pending':
      return {
        label: 'Pending review',
        tone: 'warning',
        description:
          'We’ve received your document and are reviewing it. This usually takes a little while.',
      };
    case 'rejected':
      return {
        label: 'Not approved',
        tone: 'danger',
        description:
          'We couldn’t verify your status from the document provided. You can try again.',
      };
    default:
      return {
        label: 'Not verified',
        tone: 'neutral',
        description: 'Verify your student status to unlock and redeem offers.',
      };
  }
}
