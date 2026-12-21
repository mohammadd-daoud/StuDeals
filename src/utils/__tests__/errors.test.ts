import { AppError, getErrorMessage, toAppError } from '../errors';

describe('error helpers', () => {
  describe('getErrorMessage', () => {
    it('reads Error.message', () => {
      expect(getErrorMessage(new Error('bad'))).toBe('bad');
    });
    it('passes through strings', () => {
      expect(getErrorMessage('plain')).toBe('plain');
    });
    it('reads message from error-like objects', () => {
      expect(getErrorMessage({ message: 'obj' })).toBe('obj');
    });
    it('falls back for unknown shapes', () => {
      expect(getErrorMessage(123)).toMatch(/went wrong/i);
    });
  });

  describe('toAppError', () => {
    it('returns existing AppError unchanged', () => {
      const original = new AppError('x', 'forbidden');
      expect(toAppError(original)).toBe(original);
    });
    it('maps Postgres unique violation to conflict', () => {
      const result = toAppError({ code: '23505', message: 'dup' });
      expect(result.code).toBe('conflict');
    });
    it('maps 401 status to unauthorized', () => {
      const result = toAppError({ status: 401, message: 'no' });
      expect(result.code).toBe('unauthorized');
    });
    it('uses the fallback message when provided', () => {
      const result = toAppError(new Error('low-level'), 'friendly');
      expect(result.message).toBe('friendly');
    });
  });
});
