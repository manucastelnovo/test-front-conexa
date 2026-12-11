import { describe, expect, it, vi } from 'vitest';
import { createFakeRepository, FAKE_TOTAL_PAGES } from '@/test/fakeRepository';
import { morty, rick, summer, birdperson } from '@/test/fixtures/characters';
import { loadCharacterPage } from './loadCharacterPage';

describe('loadCharacterPage', () => {
  it("returns status 'ready' with the requested page", async () => {
    const repository = createFakeRepository();
    const getCharacters = vi.spyOn(repository, 'getCharacters');

    const result = await loadCharacterPage(repository, 2);

    expect(getCharacters).toHaveBeenCalledWith(2);
    expect(result).toEqual({
      status: 'ready',
      data: { items: [summer, birdperson], page: 2, totalPages: FAKE_TOTAL_PAGES },
    });
  });

  it('returns the first page with its characters', async () => {
    const result = await loadCharacterPage(createFakeRepository(), 1);

    expect(result).toMatchObject({ status: 'ready', data: { items: [rick, morty], page: 1 } });
  });

  it("returns status 'error' (does not throw) and logs the cause when the repository fails", async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const cause = new Error('Rick & Morty API 500: /character?page=1');
    const repository = createFakeRepository({ getCharacters: () => Promise.reject(cause) });

    const result = await loadCharacterPage(repository, 1);

    expect(result.status).toBe('error');
    expect(result).toHaveProperty('message', expect.stringMatching(/characters/i));
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), cause);
  });
});
