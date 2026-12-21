import { AppError } from '../errors';
import { err, ok, tryCatch, unwrap } from '../result';

describe('Result helpers', () => {
  it('ok wraps a value', () => {
    const result = ok(42);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(42);
  });

  it('err wraps an error', () => {
    const error = new AppError('nope', 'validation');
    const result = err(error);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe(error);
  });

  it('unwrap returns the value when ok', () => {
    expect(unwrap(ok('value'))).toBe('value');
  });

  it('unwrap throws when not ok', () => {
    const error = new AppError('boom', 'unknown');
    expect(() => unwrap(err(error))).toThrow(error);
  });

  describe('tryCatch', () => {
    it('captures a successful result', async () => {
      const result = await tryCatch(async () => 'ok');
      expect(result).toEqual({ ok: true, value: 'ok' });
    });

    it('converts thrown errors into an AppError result', async () => {
      const result = await tryCatch(async () => {
        throw new Error('kaboom');
      }, 'fallback');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toBeInstanceOf(AppError);
        expect(result.error.message).toBe('fallback');
      }
    });
  });
});
