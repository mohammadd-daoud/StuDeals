/**
 * Centralised error handling. Services translate unknown/SDK errors into a
 * single `AppError` shape so the UI can render consistent, user-safe messages
 * while preserving the original cause for logging.
 */

export type AppErrorCode =
  | 'unknown'
  | 'network'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'rate_limited'
  | 'storage'
  | 'expired';

export class AppError extends Error {
  readonly code: AppErrorCode;
  override readonly cause?: unknown;

  constructor(message: string, code: AppErrorCode = 'unknown', cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
    // Restore prototype chain for instanceof across transpilation targets.
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/** True when the value is a record-like object (non-null, non-array). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Extract a human-readable message from any thrown value. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (isRecord(error) && typeof error.message === 'string') {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

/**
 * Map a Postgres/PostgREST/Supabase error code onto an `AppErrorCode`.
 * Falls back to inspecting common HTTP-style status fields.
 */
function inferCode(error: unknown): AppErrorCode {
  if (!isRecord(error)) {
    return 'unknown';
  }
  const pgCode = typeof error.code === 'string' ? error.code : undefined;
  const status = typeof error.status === 'number' ? error.status : undefined;

  if (pgCode === '23505') return 'conflict';
  if (pgCode === '23503' || pgCode === '23514') return 'validation';
  if (pgCode === 'PGRST301' || status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404 || pgCode === 'PGRST116') return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limited';
  if (status !== undefined && status >= 500) return 'network';

  const message = getErrorMessage(error).toLowerCase();
  if (message.includes('network') || message.includes('fetch')) return 'network';
  return 'unknown';
}

/** Normalise any thrown value into an `AppError`. Idempotent. */
export function toAppError(error: unknown, fallbackMessage?: string): AppError {
  if (error instanceof AppError) {
    return error;
  }
  const code = inferCode(error);
  const message = fallbackMessage ?? getErrorMessage(error);
  return new AppError(message, code, error);
}
