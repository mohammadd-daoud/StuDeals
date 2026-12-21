import type { Enums } from './database.types';

/**
 * Domain models (camelCase) consumed by the UI layer. Feature services map
 * snake_case database rows onto these shapes so components never depend on the
 * raw Postgres schema.
 */

export type UserRole = Enums<'user_role'>;
export type VerificationStatus = Enums<'verification_status'>;
export type VerificationProvider = Enums<'verification_provider'>;
export type OfferStatus = Enums<'offer_status'>;
export type RedemptionStatus = Enums<'redemption_status'>;
export type NotificationType = Enums<'notification_type'>;

export interface Profile {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

/** Aggregated profile returned by the `get_user_profile()` RPC. */
export interface ProfileSummary {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  verificationStatus: VerificationStatus;
  university: string | null;
  createdAt: string;
  savedCount: number;
  redemptionCount: number;
  unreadNotifications: number;
  /** Null until the user finishes the taste-picker after signing up. */
  onboardingCompletedAt: string | null;
  termsAcceptedAt: string | null;
  termsVersion: string | null;
  /** Categories chosen during onboarding; drives personalised ordering. */
  preferredCategoryIds: string[];
}

/** A star rating a student left for a business after redeeming an offer. */
export interface BusinessRating {
  id: string;
  businessId: string;
  stars: number;
  comment: string | null;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sortOrder: number;
}

export interface Business {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  active: boolean;
  /** Cached average of `business_ratings`, null until someone rates it. */
  ratingAvg: number | null;
  ratingCount: number;
  createdAt: string;
}

export interface Offer {
  id: string;
  categoryId: string | null;
  businessId: string | null;
  title: string;
  subtitle: string | null;
  merchant: string;
  description: string;
  imageUrl: string | null;
  terms: string | null;
  status: OfferStatus;
  startsAt: string | null;
  expiresAt: string | null;
  redemptionLimit: number | null;
  /**
   * Rating of the offer's parent business, joined at read time rather than
   * stored on the offer. Null when the offer has no business or nobody has
   * rated it yet.
   */
  businessRatingAvg: number | null;
  businessRatingCount: number;
  createdAt: string;
}

export interface StudentVerification {
  id: string;
  userId: string;
  provider: VerificationProvider;
  externalId: string | null;
  documentUrl: string | null;
  status: VerificationStatus;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Redemption {
  id: string;
  userId: string;
  offerId: string;
  code: string;
  status: RedemptionStatus;
  redeemedAt: string;
  expiresAt: string | null;
}

/** A redemption joined with its parent offer, for history lists. */
export interface RedemptionWithOffer extends Redemption {
  offer: Pick<Offer, 'id' | 'title' | 'merchant' | 'imageUrl'> | null;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}
