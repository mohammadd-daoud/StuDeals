import type { Business } from '@/types/models';
import type { Coordinates } from '@/utils/geo';

/**
 * A business guaranteed to carry a map pin. The intersection narrows the
 * model's nullable `latitude`/`longitude` down to plain numbers.
 */
export type PinnedBusiness = Business & Coordinates;
