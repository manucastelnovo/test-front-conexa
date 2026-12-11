import type { CharacterRepository } from '@/services/characterRepository';
import type { Character, Episode } from '@/shared/types';
import { splitEpisodes } from '../domain/splitEpisodes';

export type MissingSlot = 'c1' | 'c2';

/** Guarded state machine: episodes are only requested once both characters are selected. */
export type EpisodesView =
  | { status: 'missing'; missing: MissingSlot[] }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      onlyA: Episode[];
      shared: Episode[];
      onlyB: Episode[];
      characters: [Character, Character];
    };

const LOAD_ERROR = 'Could not load the episodes. Please try again.';

export async function loadEpisodesView(
  repository: CharacterRepository,
  c1: number | null,
  c2: number | null,
): Promise<EpisodesView> {
  // The same character on both sides is never a valid pair: treat #2 as missing.
  const second = c2 !== null && c2 === c1 ? null : c2;

  const missing: MissingSlot[] = [];
  if (c1 === null) missing.push('c1');
  if (second === null) missing.push('c2');
  if (c1 === null || second === null) return { status: 'missing', missing };

  try {
    // One request for both: they may not be on the page currently shown.
    const found = await repository.getCharactersByIds([c1, second]);
    const characterA = found.find((c) => c.id === c1);
    const characterB = found.find((c) => c.id === second);
    if (!characterA || !characterB) {
      const slot = characterA ? '#2' : '#1';
      return { status: 'error', message: `Character ${slot} could not be found.` };
    }

    const split = splitEpisodes(characterA.episodeIds, characterB.episodeIds);
    const union = [...split.onlyA, ...split.shared, ...split.onlyB];
    const episodes = await repository.getEpisodesByIds(union);

    const byId = new Map(episodes.map((episode) => [episode.id, episode]));
    const resolve = (ids: number[]) =>
      ids.flatMap((id) => {
        const episode = byId.get(id);
        return episode ? [episode] : [];
      });

    return {
      status: 'ready',
      onlyA: resolve(split.onlyA),
      shared: resolve(split.shared),
      onlyB: resolve(split.onlyB),
      characters: [characterA, characterB],
    };
  } catch {
    return { status: 'error', message: LOAD_ERROR };
  }
}
