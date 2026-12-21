import type { Tables } from '@/types/database.types';

import { mapOffer, mapProfileSummary } from '../mappers';

describe('mappers', () => {
  it('maps an offer row to camelCase domain model', () => {
    const row: Tables<'offers'> = {
      id: 'o1',
      category_id: 'c1',
      business_id: 'b1',
      title: 'Title',
      subtitle: 'Sub',
      merchant: 'Merchant',
      description: 'Desc',
      image_url: 'https://img',
      terms: 'Terms',
      status: 'active',
      starts_at: null,
      expires_at: '2026-12-31T00:00:00.000Z',
      redemption_limit: 1,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
      deleted_at: null,
    };
    expect(mapOffer(row)).toEqual({
      id: 'o1',
      categoryId: 'c1',
      businessId: 'b1',
      title: 'Title',
      subtitle: 'Sub',
      merchant: 'Merchant',
      description: 'Desc',
      imageUrl: 'https://img',
      terms: 'Terms',
      status: 'active',
      startsAt: null,
      expiresAt: '2026-12-31T00:00:00.000Z',
      redemptionLimit: 1,
      // No business embedded in this query, so the offer maps as unrated.
      businessRatingAvg: null,
      businessRatingCount: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  describe('offer rating join', () => {
    const base: Tables<'offers'> = {
      id: 'o1',
      category_id: null,
      business_id: 'b1',
      title: 'Title',
      subtitle: null,
      merchant: 'Merchant',
      description: 'Desc',
      image_url: null,
      terms: null,
      status: 'active',
      starts_at: null,
      expires_at: null,
      redemption_limit: null,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
      deleted_at: null,
    };

    it('reads the rating from an embedded business object', () => {
      const mapped = mapOffer({ ...base, business: { rating_avg: 4.5, rating_count: 12 } });
      expect(mapped.businessRatingAvg).toBe(4.5);
      expect(mapped.businessRatingCount).toBe(12);
    });

    it('accepts the array shape PostgREST can return for an embed', () => {
      const mapped = mapOffer({ ...base, business: [{ rating_avg: 3.25, rating_count: 4 }] });
      expect(mapped.businessRatingAvg).toBe(3.25);
      expect(mapped.businessRatingCount).toBe(4);
    });

    it('treats an unrated or missing business as no rating, not zero stars', () => {
      // rating_avg is null until someone rates, and RLS can hide the business
      // entirely — neither should render as a 0.0 score.
      expect(mapOffer({ ...base, business: null }).businessRatingAvg).toBeNull();
      expect(mapOffer({ ...base, business: [] }).businessRatingAvg).toBeNull();
      expect(
        mapOffer({ ...base, business: { rating_avg: null, rating_count: 0 } }).businessRatingAvg,
      ).toBeNull();
    });
  });

  it('decodes the get_user_profile JSON with sane defaults', () => {
    const summary = mapProfileSummary({
      id: 'u1',
      fullName: 'A B',
      verificationStatus: 'approved',
      savedCount: 3,
    });
    expect(summary.id).toBe('u1');
    expect(summary.verificationStatus).toBe('approved');
    expect(summary.savedCount).toBe(3);
    expect(summary.redemptionCount).toBe(0);
    expect(summary.role).toBe('student');
  });

  describe('onboarding + legal fields', () => {
    it('defaults a profile with no onboarding data to an unonboarded state', () => {
      const summary = mapProfileSummary({ id: 'u1' });
      // Null here is what sends a brand-new account to the taste picker.
      expect(summary.onboardingCompletedAt).toBeNull();
      expect(summary.termsAcceptedAt).toBeNull();
      expect(summary.termsVersion).toBeNull();
      expect(summary.preferredCategoryIds).toEqual([]);
    });

    it('reads back onboarding completion and accepted terms', () => {
      const summary = mapProfileSummary({
        id: 'u1',
        onboardingCompletedAt: '2026-08-24T10:00:00.000Z',
        termsAcceptedAt: '2026-08-24T10:00:00.000Z',
        termsVersion: '2026-08-24',
        preferredCategoryIds: ['c1', 'c2'],
      });
      expect(summary.onboardingCompletedAt).toBe('2026-08-24T10:00:00.000Z');
      expect(summary.termsVersion).toBe('2026-08-24');
      expect(summary.preferredCategoryIds).toEqual(['c1', 'c2']);
    });

    it('survives a malformed preference payload rather than crashing the app', () => {
      // jsonb_agg returns null for an empty set, and a bad row could yield junk.
      expect(
        mapProfileSummary({ id: 'u1', preferredCategoryIds: null }).preferredCategoryIds,
      ).toEqual([]);
      expect(
        mapProfileSummary({ id: 'u1', preferredCategoryIds: 'not-an-array' }).preferredCategoryIds,
      ).toEqual([]);
      expect(
        mapProfileSummary({ id: 'u1', preferredCategoryIds: ['c1', null, 7] }).preferredCategoryIds,
      ).toEqual(['c1']);
    });
  });
});
