import type { Character, Episode, Paginated } from '@/shared/types';
import type { CharacterRepository } from './characterRepository';
import type { CharacterDto, EpisodeDto, PageDto } from './adapters/dtos';
import { toCharacter } from './adapters/toCharacter';
import { toEpisode } from './adapters/toEpisode';

export const DEFAULT_API_BASE_URL = 'https://rickandmortyapi.com/api';

/**
 * Server-side override (e.g. a mirror or a local mock). Not `NEXT_PUBLIC_`: the browser-side
 * favorites requests always use the public default.
 */
export const API_BASE_URL = process.env.RICK_AND_MORTY_API_URL || DEFAULT_API_BASE_URL;

/** The API data is public and practically static: cache it for a day (ISR at data level). */
export const ONE_DAY = 60 * 60 * 24;

class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`Rick & Morty API ${status}: ${path}`);
    this.name = 'ApiError';
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    next: { revalidate: ONE_DAY },
  });
  if (!res.ok) throw new ApiError(res.status, path);
  return res.json() as Promise<T>;
}

async function getCharacterPage(page: number): Promise<Paginated<Character>> {
  const body = await get<PageDto<CharacterDto>>(`/character?page=${page}`);
  return { items: body.results.map(toCharacter), page, totalPages: body.info.pages };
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
    /**
     * The API answers 404 for a page past the last one (e.g. a hand-edited `?p1=999`).
     * That is an empty page, not a failure: return no items plus the real total, read from page 1.
     */
    async getCharacters(page: number): Promise<Paginated<Character>> {
      try {
        return await getCharacterPage(page);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404 || page <= 1) throw error;
        const { totalPages } = await getCharacterPage(1);
        return { items: [], page, totalPages };
      }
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
