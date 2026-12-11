import type { Metadata } from 'next';
import type { CharacterRepository } from '@/services';
import type { Character } from '@/shared/types';
import { PRODUCT_NAME } from '@/shared/constants/brand';
import { splitEpisodes } from '../domain/splitEpisodes';

/** A matchup as a link preview shows it: the two characters and the size of each list. */
export interface MatchupPreview {
  first: Character;
  second: Character;
  counts: { onlyA: number; shared: number; onlyB: number };
}

/**
 * Cheap summary for link previews (document metadata and the `/og` image). It needs only the
 * two characters, one request that the page's own episodes loader makes too (cached), and
 * counts from their episode ids, so no episode is fetched. Any incomplete or failed pair is
 * `null`: a preview then falls back to the generic one, it never fails.
 */
export async function loadMatchupPreview(
  repository: CharacterRepository,
  c1: number | null,
  c2: number | null,
): Promise<MatchupPreview | null> {
  if (c1 === null || c2 === null || c1 === c2) return null;

  try {
    const found = await repository.getCharactersByIds([c1, c2]);
    const first = found.find((c) => c.id === c1);
    const second = found.find((c) => c.id === c2);
    if (!first || !second) return null;

    const split = splitEpisodes(first.episodeIds, second.episodeIds);
    return {
      first,
      second,
      counts: { onlyA: split.onlyA.length, shared: split.shared.length, onlyB: split.onlyB.length },
    };
  } catch (error) {
    console.error('loadMatchupPreview failed', error);
    return null;
  }
}

/** Path of the Open Graph image for a pair; without one, the generic branded image. */
export function matchupImagePath(c1: number | null, c2: number | null): string {
  return c1 !== null && c2 !== null ? `/og?c1=${c1}&c2=${c2}` : '/og';
}

/**
 * Document metadata for the page: a shared link names the pair and points to its own preview
 * image. Without a complete pair it returns nothing, so the layout's defaults apply.
 */
export async function loadMatchupMetadata(
  repository: CharacterRepository,
  c1: number | null,
  c2: number | null,
): Promise<Metadata> {
  const preview = await loadMatchupPreview(repository, c1, c2);
  if (!preview) return {};

  const { first, second, counts } = preview;
  const title = `${first.name} vs ${second.name} · ${PRODUCT_NAME}`;
  const description = `${counts.shared} shared episodes, ${counts.onlyA} only with ${first.name}, ${counts.onlyB} only with ${second.name}.`;
  const image = {
    url: matchupImagePath(first.id, second.id),
    width: 1200,
    height: 630,
    alt: `${first.name} vs ${second.name}: ${description}`,
  };

  return {
    title,
    description,
    openGraph: { title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
