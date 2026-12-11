import type { Character, Episode, Paginated } from '@/shared/types';
import { CHARACTERS_PAGE_SIZE, type CharacterRepository } from './characterRepository';
import type { CharacterDto, EpisodeDto, PageDto } from './adapters/dtos';
import { toCharacter } from './adapters/toCharacter';
import { toEpisode } from './adapters/toEpisode';

const DEFAULT_API_BASE_URL = 'https://rickandmortyapi.com/api';

/**
 * Server-side override (e.g. a mirror or a local mock). Not `NEXT_PUBLIC_`: the browser-side
 * favorites requests always use the public default.
 */
const API_BASE_URL = process.env.RICK_AND_MORTY_API_URL || DEFAULT_API_BASE_URL;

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

/** Pause before the single retry of a transient failure. */
const RETRY_DELAY_MS = 300;

/** Rate limiting (429) and server errors (5xx) are worth one more try; 4xx are not. */
function isTransient(status: number): boolean {
  return status === 429 || status >= 500;
}

/** The REST API always serves 20 characters per page; the app shows `CHARACTERS_PAGE_SIZE`. */
const API_PAGE_SIZE = 20;

/**
 * Where app page N lives in the API: its first character is at offset `(N - 1) * 10`, so app
 * pages 1 and 2 are the two halves of API page 1, pages 3 and 4 of API page 2, and so on.
 */
function toApiPage(page: number): { apiPage: number; start: number } {
  const offset = (page - 1) * CHARACTERS_PAGE_SIZE;
  return { apiPage: Math.floor(offset / API_PAGE_SIZE) + 1, start: offset % API_PAGE_SIZE };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface RickAndMortyRepositoryOptions {
  /** Delay before retrying a 429/5xx once. Tests pass 0 so no real time passes. */
  retryDelayMs?: number;
}

export function createRickAndMortyRepository({
  retryDelayMs = RETRY_DELAY_MS,
}: RickAndMortyRepositoryOptions = {}): CharacterRepository {
  async function get<T>(path: string): Promise<T> {
    const url = `${API_BASE_URL}${path}`;
    const init: RequestInit = { next: { revalidate: ONE_DAY } };
    let res = await fetch(url, init);
    if (isTransient(res.status)) {
      await wait(retryDelayMs);
      res = await fetch(url, init);
    }
    if (!res.ok) throw new ApiError(res.status, path);
    return res.json() as Promise<T>;
  }

  /**
   * Both halves of an API page request the same URL, so the second one is served by the data
   * cache: paging through the app costs no extra API calls. The last page may hold fewer than
   * `CHARACTERS_PAGE_SIZE`, and a half past the end of the last API page is simply empty.
   */
  async function getCharacterPage(page: number): Promise<Paginated<Character>> {
    const { apiPage, start } = toApiPage(page);
    const body = await get<PageDto<CharacterDto>>(`/character?page=${apiPage}`);
    return {
      items: body.results.slice(start, start + CHARACTERS_PAGE_SIZE).map(toCharacter),
      page,
      totalPages: Math.ceil(body.info.count / CHARACTERS_PAGE_SIZE),
    };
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

  return {
    /**
     * The API answers 404 for a page past the last one (e.g. a hand-edited `?p1=999`).
     * That is an empty page, not a failure: return no items plus the real total, read from page 1.
     * A 404 on the first API page is a real failure.
     */
    async getCharacters(page: number): Promise<Paginated<Character>> {
      try {
        return await getCharacterPage(page);
      } catch (error) {
        const isFirstApiPage = toApiPage(page).apiPage === 1;
        if (!(error instanceof ApiError) || error.status !== 404 || isFirstApiPage) throw error;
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
