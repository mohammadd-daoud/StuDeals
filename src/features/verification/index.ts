export { verificationService } from './services/verificationService';
export {
  useLatestVerification,
  useVerificationHistory,
  useVerification,
  useDocumentUrl,
} from './hooks/useVerification';
export {
  useSubmitVerification,
  useActiveVerificationProvider,
} from './hooks/useSubmitVerification';
export { getVerificationProvider } from './providers';
export type { VerificationSubmission, VerificationProviderAdapter } from './providers/types';
export { verificationStatusMeta } from './utils';
export { VerificationStatusCard } from './components/VerificationStatusCard';
export { DocumentUploadCard } from './components/DocumentUploadCard';
