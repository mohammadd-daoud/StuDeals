import { AppError, toAppError } from './errors';

/**
 * A lightweight discriminated-union Result type. Services that perform work
 * which can fail in expected ways return `Result` instead of throwing, so call
 * sites must handle both branches explicitly.
 */
export type Result<T, E = AppError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E = AppError>(error: E): Result<never, E> {
  return { ok: false, error };
}

/** Run an async function and capture any thrown value as an `AppError`. */
export async function tryCatch<T>(
  fn: () => Promise<T>,
  fallbackMessage?: string,
): Promise<Result<T, AppError>> {
  try {
    return ok(await fn());
  } catch (error) {
    return err(toAppError(error, fallbackMessage));
  }
}

/** Unwrap a Result, throwing the error when not ok. Use at trusted boundaries. */
export function unwrap<T, E>(result: Result<T, E>): T {
  if (result.ok) {
    return result.value;
  }
  throw result.error;
}
