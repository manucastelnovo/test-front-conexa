import type { SearchParamsRecord } from './parseSelection';

/** Rick Sanchez: shown as Character #1 when the page is opened with no state in the URL. */
export const DEFAULT_FIRST_CHARACTER_ID = 1;

/**
 * Where a bare entry (`/` with no params) should go, or `null` to render as is.
 * Only a URL with no params at all gets the default, so clearing every
 * selection (which keeps an empty `c1=`/`c2=`) never re-selects Rick.
 */
export function defaultSelectionHref(params: SearchParamsRecord, pathname = '/'): string | null {
  if (Object.keys(params).length > 0) return null;
  return `${pathname}?c1=${DEFAULT_FIRST_CHARACTER_ID}`;
}
