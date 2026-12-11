import type { Character, Episode, Paginated } from '@/shared/types';

/**
 * Characters per page, fixed on every device so a shared `?p1&p2` link shows the same cards
 * everywhere. Implementations map it onto whatever page size their source uses.
 */
export const CHARACTERS_PAGE_SIZE = 10;

/** Port every loader and hook depends on; the REST adapter is one implementation. */
export interface CharacterRepository {
  /** Page `page` (1-based) of `CHARACTERS_PAGE_SIZE` characters; a page past the last one has no items. */
  getCharacters(page: number): Promise<Paginated<Character>>;
  getCharactersByIds(ids: number[]): Promise<Character[]>;
  getEpisodesByIds(ids: number[]): Promise<Episode[]>;
}
