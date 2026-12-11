import type { Episode } from '@/shared/types';

export interface MatchupStats {
  /** Episodes both characters appear in. */
  sharedCount: number;
  /** Distinct episodes either character appears in. */
  totalCount: number;
  /** `sharedCount` over `totalCount`, rounded to a whole percent (0 when there are none). */
  sharedPercent: number;
  /** Seasons with at least one shared episode, ascending, from the `SxxEyy` codes. */
  seasons: number[];
  /** Earliest shared episode (lists are sorted by id), or `null` when they never meet. */
  firstShared: Episode | null;
}

interface SplitLists {
  onlyA: Episode[];
  shared: Episode[];
  onlyB: Episode[];
}

const SEASON_CODE = /^S(\d+)E\d+$/;

/** Season number of an episode code like `S03E07`, or `null` when the code has another shape. */
function seasonOf(code: string): number | null {
  const match = SEASON_CODE.exec(code);
  return match ? Number(match[1]) : null;
}

/** Summary of a comparison: how much the two characters overlap, and where they first meet. */
export function matchupStats({ onlyA, shared, onlyB }: SplitLists): MatchupStats {
  const sharedCount = shared.length;
  const totalCount = onlyA.length + sharedCount + onlyB.length;
  const sharedPercent = totalCount === 0 ? 0 : Math.round((sharedCount / totalCount) * 100);

  const seasons = new Set<number>();
  for (const episode of shared) {
    const season = seasonOf(episode.code);
    if (season !== null) seasons.add(season);
  }

  return {
    sharedCount,
    totalCount,
    sharedPercent,
    seasons: [...seasons].sort((a, b) => a - b),
    firstShared: shared[0] ?? null,
  };
}
