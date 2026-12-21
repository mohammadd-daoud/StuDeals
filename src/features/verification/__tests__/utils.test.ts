import { verificationStatusMeta } from '../utils';

describe('verificationStatusMeta', () => {
  it('maps approved to a success "Verified" badge', () => {
    const meta = verificationStatusMeta('approved');
    expect(meta.tone).toBe('success');
    expect(meta.label).toMatch(/Verified/i);
  });

  it('maps pending to a warning tone', () => {
    expect(verificationStatusMeta('pending').tone).toBe('warning');
  });

  it('maps rejected to a danger tone', () => {
    expect(verificationStatusMeta('rejected').tone).toBe('danger');
  });

  it('falls back to a neutral tone for no verification', () => {
    expect(verificationStatusMeta(null).tone).toBe('neutral');
  });
});
