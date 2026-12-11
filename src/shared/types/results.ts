export interface Paginated<T> {
  items: T[];
  page: number;
  totalPages: number;
}

/** Result of a server loader: expected failures are values, never thrown. */
export type LoadResult<T> =
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };
