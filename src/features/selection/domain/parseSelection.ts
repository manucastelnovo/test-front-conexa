/** Shape of Next.js `searchParams` once awaited. */
export type SearchParamsRecord = Record<string, string | string[] | undefined>;

export interface Selection {
  c1: number | null;
  c2: number | null;
  p1: number;
  p2: number;
}

const POSITIVE_INTEGER = /^[1-9]\d*$/;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toPositiveInt(value: string | string[] | undefined): number | null {
  const raw = firstValue(value)?.trim();
  if (!raw || !POSITIVE_INTEGER.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Validates the URL state. Invalid ids become `null`, invalid pages fall back
 * to 1, and the same character can never be selected on both sides.
 */
export function parseSelection(params: SearchParamsRecord): Selection {
  const c1 = toPositiveInt(params.c1);
  const c2 = toPositiveInt(params.c2);

  return {
    c1,
    c2: c2 !== null && c2 === c1 ? null : c2,
    p1: toPositiveInt(params.p1) ?? 1,
    p2: toPositiveInt(params.p2) ?? 1,
  };
}
