import { redemptionStatusMeta } from '../utils';

describe('redemptionStatusMeta', () => {
  const future = '2999-01-01T00:00:00.000Z';
  const past = '2000-01-01T00:00:00.000Z';

  it('treats an active, unexpired redemption as Active', () => {
    expect(redemptionStatusMeta('active', future)).toEqual({ label: 'Active', tone: 'success' });
  });

  it('treats an active but past-expiry redemption as Expired', () => {
    expect(redemptionStatusMeta('active', past)).toEqual({ label: 'Expired', tone: 'danger' });
  });

  it('treats a used redemption as Used', () => {
    expect(redemptionStatusMeta('used', future)).toEqual({ label: 'Used', tone: 'neutral' });
  });

  it('treats an explicitly expired redemption as Expired', () => {
    expect(redemptionStatusMeta('expired', future)).toEqual({ label: 'Expired', tone: 'danger' });
  });
});
