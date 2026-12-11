import type { CharacterRepository } from '@/services';
import type { Character, LoadResult, Paginated } from '@/shared/types';

export type CharacterPageResult = LoadResult<Paginated<Character>>;

/** Server loader: one page of characters. Expected API failures become `status: 'error'`. */
export async function loadCharacterPage(
  repository: CharacterRepository,
  page: number,
): Promise<CharacterPageResult> {
  try {
    const data = await repository.getCharacters(page);
    return { status: 'ready', data };
  } catch (error) {
    console.error('loadCharacterPage failed', error);
    return { status: 'error', message: 'Could not load the characters. Please try again.' };
  }
}
