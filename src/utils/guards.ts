/** Type guards and small assertion helpers. */

/** Narrows out null/undefined; handy as an Array.filter predicate. */
export function isNonNullable<T>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Exhaustiveness check for discriminated unions. Calling this in a `default`
 * branch causes a compile error if a union member is left unhandled.
 */
export function assertNever(value: never, message = 'Unhandled union member'): never {
  throw new Error(`${message}: ${String(value)}`);
}
