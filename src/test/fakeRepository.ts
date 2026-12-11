import type { CharacterRepository } from '@/services/characterRepository';
import { allCharacters } from './fixtures/characters';
import { allEpisodes } from './fixtures/episodes';

export const FAKE_PAGE_SIZE = 2;
export const FAKE_TOTAL_PAGES = 3;

function pageOf(page: number) {
  const start = (page - 1) * FAKE_PAGE_SIZE;
  return allCharacters.slice(start, start + FAKE_PAGE_SIZE);
}

/**
 * In-memory CharacterRepository. Pass it by parameter to loaders/hooks.
 * Override one method to simulate failures:
 * `createFakeRepository({ getEpisodesByIds: () => Promise.reject(new Error('boom')) })`.
 */
export function createFakeRepository(
  overrides: Partial<CharacterRepository> = {},
): CharacterRepository {
  return {
    getCharacters: async (page) => ({ items: pageOf(page), page, totalPages: FAKE_TOTAL_PAGES }),
    getCharactersByIds: async (ids) => allCharacters.filter((c) => ids.includes(c.id)),
    getEpisodesByIds: async (ids) => allEpisodes.filter((e) => ids.includes(e.id)),
    ...overrides,
  };
}
