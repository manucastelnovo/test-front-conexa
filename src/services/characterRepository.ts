import type { Character, Episode, Paginated } from '@/shared/types';

/** Port every loader and hook depends on; the REST adapter is one implementation. */
export interface CharacterRepository {
  getCharacters(page: number): Promise<Paginated<Character>>;
  getCharactersByIds(ids: number[]): Promise<Character[]>;
  getEpisodesByIds(ids: number[]): Promise<Episode[]>;
}
