import { supabase } from '@/lib/supabase';
import { AppError } from '@/utils/errors';
import { tryCatch, type Result } from '@/utils/result';

export interface EmailDomainCheckResult {
  matched: boolean;
  domain?: string;
  university?: string;
  already_verified?: boolean;
  auto_verified?: boolean;
  reason?: string;
}

export const universityService = {
  async checkEmailDomain(): Promise<Result<EmailDomainCheckResult>> {
    return tryCatch(async () => {
      const { data, error } = await supabase.rpc('check_email_domain');
      if (error) throw new AppError(error.message, 'unknown', error);
      return data as unknown as EmailDomainCheckResult;
    }, 'Could not check email domain.');
  },
};
