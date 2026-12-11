'use client';

import { useCallback, useEffect, useState } from 'react';
import { repository as productionRepository, type CharacterRepository } from '@/services/repository';
import type { Character } from '@/shared/types';

export type FavoriteCharacters =
  | { status: 'loading'; characters: Character[]; retry: () => void }
  | { status: 'error'; message: string; characters: Character[]; retry: () => void }
  | { status: 'ready'; characters: Character[]; retry: () => void };

type Settled =
  | { status: 'ready'; characters: Character[] }
  | { status: 'error'; message: string };

interface SettledRequest {
  key: string;
  attempt: number;
  result: Settled;
}

const LOAD_ERROR = 'Could not load your favorites.';

/**
 * Client-side fetch of the favorite characters' details (the only client fetch: favorites live
 * in localStorage). One batch request per change of `ids`; stale responses are ignored.
 * Characters come back in the order of `ids`.
 */
export function useFavoriteCharacters(
  ids: number[],
  repository: CharacterRepository = productionRepository,
): FavoriteCharacters {
  const key = ids.join(',');
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<SettledRequest | null>(null);

  useEffect(() => {
    if (key === '') return;
    let active = true;
    const requested = key.split(',').map(Number);

    repository.getCharactersByIds(requested).then(
      (found) => {
        if (!active) return;
        const byId = new Map(found.map((character) => [character.id, character]));
        const characters = requested.flatMap((id) => byId.get(id) ?? []);
        setSettled({ key, attempt, result: { status: 'ready', characters } });
      },
      () => {
        if (active) setSettled({ key, attempt, result: { status: 'error', message: LOAD_ERROR } });
      },
    );

    return () => {
      active = false;
    };
  }, [key, attempt, repository]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  if (key === '') return { status: 'ready', characters: [], retry };

  const previous =
    settled?.result.status === 'ready'
      ? settled.result.characters.filter((character) => ids.includes(character.id))
      : [];

  if (!settled || settled.key !== key || settled.attempt !== attempt) {
    // Keep showing what is still a favorite while the new batch loads (no flash on removal).
    return { status: 'loading', characters: previous, retry };
  }

  if (settled.result.status === 'error') {
    return { status: 'error', message: settled.result.message, characters: [], retry };
  }

  return { status: 'ready', characters: settled.result.characters, retry };
}
