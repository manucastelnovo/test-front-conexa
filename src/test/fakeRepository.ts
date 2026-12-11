import { CHARACTERS_PAGE_SIZE, type CharacterRepository } from '@/services';
import { allCharacters } from './fixtures/characters';
import { allEpisodes } from './fixtures/episodes';

/** 25 fake characters in pages of 10: two full pages and a last one with 5. */
export const FAKE_TOTAL_PAGES = Math.ceil(allCharacters.length / CHARACTERS_PAGE_SIZE);

function pageOf(page: number) {
  const start = (page - 1) * CHARACTERS_PAGE_SIZE;
  return allCharacters.slice(start, start + CHARACTERS_PAGE_SIZE);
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
