import type { Tables } from '@/types/database.types';
import type {
  AppNotification,
  Business,
  Category,
  Offer,
  Profile,
  ProfileSummary,
  Redemption,
  StudentVerification,
} from '@/types/models';

/**
 * Pure functions mapping snake_case database rows to camelCase domain models.
 * Centralised so every feature decodes the schema identically.
 */

export function mapProfile(row: Tables<'profiles'>): Profile {
  return {
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    role: row.role,
    verificationStatus: row.verification_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapCategory(row: Tables<'categories'>): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

/**
 * The parent business as an offers query may embed it. Both fields are
 * optional because callers select different columns — the admin list asks for
 * `name`, the student-facing queries ask for the rating — and a query that
 * omits them simply maps to an unrated offer.
 */
interface EmbeddedBusinessRating {
  rating_avg?: number | null;
  rating_count?: number | null;
  /** Selected by the admin offers list; unused here but keeps the shapes compatible. */
  name?: string | null;
}

/**
 * An offers row, optionally carrying the parent business's rating columns.
 * Queries that do not request the embed simply map to a null rating.
 */
export type OfferRow = Tables<'offers'> & {
  business?: EmbeddedBusinessRating | EmbeddedBusinessRating[] | null;
};

export function mapOffer(row: OfferRow): Offer {
  // PostgREST returns an object for a many-to-one embed, but an array shape is
  // possible depending on how the relationship is resolved — accept both.
  const business = Array.isArray(row.business) ? row.business[0] : row.business;

  return {
    id: row.id,
    categoryId: row.category_id,
    businessId: row.business_id,
    title: row.title,
    subtitle: row.subtitle,
    merchant: row.merchant,
    description: row.description,
    imageUrl: row.image_url,
    terms: row.terms,
    status: row.status,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    redemptionLimit: row.redemption_limit,
    businessRatingAvg: business?.rating_avg ?? null,
    businessRatingCount: business?.rating_count ?? 0,
    createdAt: row.created_at,
  };
}

export function mapBusiness(row: Tables<'businesses'>): Business {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    categoryId: row.category_id,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone,
    instagram: row.instagram,
    website: row.website,
    active: row.active,
    ratingAvg: row.rating_avg ?? null,
    ratingCount: row.rating_count ?? 0,
    createdAt: row.created_at,
  };
}

export function mapVerification(row: Tables<'student_verifications'>): StudentVerification {
  return {
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    externalId: row.external_id,
    documentUrl: row.document_url,
    status: row.status,
    reviewNotes: row.review_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRedemption(row: Tables<'redemptions'>): Redemption {
  return {
    id: row.id,
    userId: row.user_id,
    offerId: row.offer_id,
    code: row.code,
    status: row.status,
    redeemedAt: row.redeemed_at,
    expiresAt: row.expires_at,
  };
}

export function mapNotification(row: Tables<'notifications'>): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    data: (row.data as Record<string, unknown> | null) ?? {},
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

/** Decode the JSON returned by the `get_user_profile()` RPC. */
export function mapProfileSummary(json: unknown): ProfileSummary {
  const record = (json ?? {}) as Record<string, unknown>;
  return {
    id: String(record.id ?? ''),
    fullName: (record.fullName as string | null) ?? null,
    avatarUrl: (record.avatarUrl as string | null) ?? null,
    role: (record.role as ProfileSummary['role']) ?? 'student',
    verificationStatus:
      (record.verificationStatus as ProfileSummary['verificationStatus']) ?? 'pending',
    university: (record.university as string | null) ?? null,
    createdAt: String(record.createdAt ?? ''),
    savedCount: Number(record.savedCount ?? 0),
    redemptionCount: Number(record.redemptionCount ?? 0),
    unreadNotifications: Number(record.unreadNotifications ?? 0),
    onboardingCompletedAt: (record.onboardingCompletedAt as string | null) ?? null,
    termsAcceptedAt: (record.termsAcceptedAt as string | null) ?? null,
    termsVersion: (record.termsVersion as string | null) ?? null,
    preferredCategoryIds: Array.isArray(record.preferredCategoryIds)
      ? record.preferredCategoryIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}
