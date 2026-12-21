import type { BadgeTone } from '@/components/ui/Badge';
import type { RedemptionStatus } from '@/types/models';
import { isPast } from '@/utils/format';

interface RedemptionMeta {
  label: string;
  tone: BadgeTone;
}

/** Effective status considering expiry, with display metadata. */
export function redemptionStatusMeta(
  status: RedemptionStatus,
  expiresAt: string | null,
): RedemptionMeta {
  const effectivelyExpired = status === 'active' && isPast(expiresAt);
  if (status === 'used') return { label: 'Used', tone: 'neutral' };
  if (status === 'expired' || effectivelyExpired) return { label: 'Expired', tone: 'danger' };
  return { label: 'Active', tone: 'success' };
}
