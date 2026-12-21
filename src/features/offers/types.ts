import type { Offer } from '@/types/models';

/** Filters applied to the offers list / infinite query. */
export interface OfferFilters {
  categoryId?: string | null;
  search?: string;
  /** Include expired offers in results (default false). */
  includeExpired?: boolean;
}

/** A page of offers plus the cursor needed by the infinite query. */
export interface OfferPage {
  items: Offer[];
  page: number;
  hasNextPage: boolean;
}
