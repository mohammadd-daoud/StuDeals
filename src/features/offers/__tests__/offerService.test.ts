jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';

import { offerService } from '../services/offerService';

interface QueryResult {
  data: unknown;
  error: { message: string } | null;
}

/** A chainable, thenable query-builder stub mirroring the PostgREST client. */
function makeBuilder(result: QueryResult) {
  const builder: Record<string, unknown> = {};
  for (const method of ['select', 'is', 'order', 'range', 'eq', 'neq', 'or', 'limit']) {
    builder[method] = jest.fn(() => builder);
  }
  builder.maybeSingle = jest.fn(async () => result);
  builder.single = jest.fn(async () => result);
  builder.then = (resolve: (value: QueryResult) => unknown) =>
    Promise.resolve(result).then(resolve);
  return builder;
}

const fromMock = supabase.from as unknown as jest.Mock;

function offerRow(overrides: Partial<Tables<'offers'>> = {}): Tables<'offers'> {
  return {
    id: 'o1',
    category_id: null,
    business_id: null,
    title: 'Offer',
    subtitle: null,
    merchant: 'Merchant',
    description: '',
    image_url: null,
    terms: null,
    status: 'active',
    starts_at: null,
    expires_at: null,
    redemption_limit: 1,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    deleted_at: null,
    ...overrides,
  };
}

describe('offerService.listOffers', () => {
  beforeEach(() => fromMock.mockReset());

  it('maps rows and reports no next page for a partial page', async () => {
    fromMock.mockReturnValue(makeBuilder({ data: [offerRow()], error: null }));

    const result = await offerService.listOffers({}, 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items).toHaveLength(1);
      expect(result.value.items[0]?.merchant).toBe('Merchant');
      expect(result.value.hasNextPage).toBe(false);
      expect(result.value.page).toBe(0);
    }
  });

  it('reports a next page when a full page is returned', async () => {
    const fullPage = Array.from({ length: 10 }, (_, i) => offerRow({ id: `o${i}` }));
    fromMock.mockReturnValue(makeBuilder({ data: fullPage, error: null }));

    const result = await offerService.listOffers({}, 0);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.hasNextPage).toBe(true);
  });

  it('surfaces query errors as a failed Result', async () => {
    fromMock.mockReturnValue(makeBuilder({ data: null, error: { message: 'boom' } }));

    const result = await offerService.listOffers({}, 0);

    expect(result.ok).toBe(false);
  });
});
