import type { Character, Episode, Paginated } from '@/shared/types';
import type { CharacterRepository } from './characterRepository';
import type { CharacterDto, EpisodeDto, PageDto } from './adapters/dtos';
import { toCharacter } from './adapters/toCharacter';
import { toEpisode } from './adapters/toEpisode';

export const API_BASE_URL = 'https://rickandmortyapi.com/api';

/** The API data is public and practically static: cache it for a day (ISR at data level). */
export const ONE_DAY = 60 * 60 * 24;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    next: { revalidate: ONE_DAY },
  });
  if (!res.ok) throw new Error(`Rick & Morty API ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

/**
 * Batch endpoints (`/character/1,2`) return an array, but a single id
 * returns a bare object. Empty lists never hit the API.
 */
async function getMany<T>(resource: 'character' | 'episode', ids: number[]): Promise<T[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const body = await get<T | T[]>(`/${resource}/${unique.join(',')}`);
  return Array.isArray(body) ? body : [body];
}

export function createRickAndMortyRepository(): CharacterRepository {
  return {
    async getCharacters(page: number): Promise<Paginated<Character>> {
      const body = await get<PageDto<CharacterDto>>(`/character?page=${page}`);
      return {
        items: body.results.map(toCharacter),
        page,
        totalPages: body.info.pages,
      };
    },

    async getCharactersByIds(ids: number[]): Promise<Character[]> {
      const dtos = await getMany<CharacterDto>('character', ids);
      return dtos.map(toCharacter);
    },

    async getEpisodesByIds(ids: number[]): Promise<Episode[]> {
      const dtos = await getMany<EpisodeDto>('episode', ids);
      return dtos.map(toEpisode);
    },
  };
}
