import type { CharacterRepository } from '@/services';
import type { Character, Episode, Slot, SlotKey } from '@/shared/types';
import { splitEpisodes } from '../domain/splitEpisodes';

/** Guarded state machine: episodes are only requested once both characters are selected. */
export type EpisodesView =
  | { status: 'missing'; missing: SlotKey[] }
  /** A failed request: trying again may work. */
  | { status: 'error'; message: string; retryable: true }
  /** A selected id the API does not know: retrying cannot help, clearing `notFound` does. */
  | { status: 'error'; message: string; retryable: false; notFound: Slot[] }
  | {
      status: 'ready';
      onlyA: Episode[];
      shared: Episode[];
      onlyB: Episode[];
      characters: [Character, Character];
    };

const LOAD_ERROR = 'Could not load the episodes. Please try again.';

function notFoundMessage(notFound: Slot[]): string {
  return `${notFound.map((slot) => `Character #${slot}`).join(' and ')} could not be found.`;
}

export async function loadEpisodesView(
  repository: CharacterRepository,
  c1: number | null,
  c2: number | null,
): Promise<EpisodesView> {
  // The same character on both sides is never a valid pair: treat #2 as missing.
  const second = c2 !== null && c2 === c1 ? null : c2;

  const missing: SlotKey[] = [];
  if (c1 === null) missing.push('c1');
  if (second === null) missing.push('c2');
  if (c1 === null || second === null) return { status: 'missing', missing };

  try {
    // One request for both: they may not be on the page currently shown.
    const found = await repository.getCharactersByIds([c1, second]);
    const characterA = found.find((c) => c.id === c1);
    const characterB = found.find((c) => c.id === second);
    if (!characterA || !characterB) {
      const notFound: Slot[] = [];
      if (!characterA) notFound.push(1);
      if (!characterB) notFound.push(2);
      return { status: 'error', message: notFoundMessage(notFound), retryable: false, notFound };
    }

    const split = splitEpisodes(characterA.episodeIds, characterB.episodeIds);
    const union = [...split.onlyA, ...split.shared, ...split.onlyB];
    const episodes = await repository.getEpisodesByIds(union);

    const byId = new Map(episodes.map((episode) => [episode.id, episode]));
    const unresolved = union.filter((id) => !byId.has(id));
    if (unresolved.length > 0) {
      // The lists stay usable without them, but the API data is inconsistent: leave a trace.
      console.warn(`loadEpisodesView: the API did not return episodes ${unresolved.join(', ')}`);
    }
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
  } catch (error) {
    console.error('loadEpisodesView failed', error);
    return { status: 'error', message: LOAD_ERROR, retryable: true };
  }
}
