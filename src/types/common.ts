/**
 * Shared primitive and utility types used across STUDEALS features.
 * Domain/entity types live in `database.types.ts` (generated) and the feature
 * `types.ts` modules.
 */

/** A UUID string. Aliased for readability at call sites. */
export type ID = string;

/** ISO-8601 timestamp string as returned by Postgres `timestamptz`. */
export type ISODateString = string;

export type Nullable<T> = T | null;

export type Maybe<T> = T | null | undefined;

/** Recursively make all properties optional. */
export type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

/** Cursor parameters for keyset/offset pagination. */
export interface PageParams {
  /** Zero-based page index. */
  readonly page: number;
  /** Number of rows per page. */
  readonly pageSize: number;
}

/** A single page of results returned by paginated services. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  /** Total matching rows when known, otherwise null. */
  readonly total: Nullable<number>;
  /** Whether another page exists after this one. */
  readonly hasNextPage: boolean;
}

/** Async UI lifecycle states shared by hooks and components. */
export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';
