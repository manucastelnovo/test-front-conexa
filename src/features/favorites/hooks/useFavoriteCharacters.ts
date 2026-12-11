'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { repository as productionRepository, type CharacterRepository } from '@/services/repository';
import type { Character } from '@/shared/types';
import {
  getCachedCharacter,
  getCharacterCacheVersion,
  idsToFetch,
  markUnresolvable,
  rememberCharacters,
  subscribeToCharacterCache,
} from '../store/favoriteCharacterCache';

export type FavoriteCharacters =
  | { status: 'loading'; characters: Character[]; retry: () => void }
  | { status: 'error'; message: string; characters: Character[]; retry: () => void }
  | { status: 'ready'; characters: Character[]; retry: () => void };

interface FailedRequest {
  key: string;
  attempt: number;
}

const LOAD_ERROR = 'Could not load your favorites.';

/**
 * Details of the favorite characters, in the order of `ids`. Characters already known (the card
 * a favorite was starred from, or an earlier response) come from an in-memory cache with no
 * request; only the missing ids are fetched, in one batch. Stale responses still fill the cache,
 * which is harmless: what is shown is always derived from the current `ids`.
 */
export function useFavoriteCharacters(
  ids: number[],
  repository: CharacterRepository = productionRepository,
): FavoriteCharacters {
  // Re-render whenever the cache gains characters.
  useSyncExternalStore(subscribeToCharacterCache, getCharacterCacheVersion, getCharacterCacheVersion);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState<FailedRequest | null>(null);

  const missing = idsToFetch(ids);
  const missingKey = missing.join(',');

  useEffect(() => {
    if (missingKey === '') return;
    let active = true;
    const requested = missingKey.split(',').map(Number);

    repository.getCharactersByIds(requested).then(
      (found) => {
        rememberCharacters(found);
        const foundIds = new Set(found.map(({ id }) => id));
        markUnresolvable(requested.filter((id) => !foundIds.has(id)));
      },
      () => {
        if (active) setFailed({ key: missingKey, attempt });
      },
    );

    return () => {
      active = false;
    };
  }, [missingKey, attempt, repository]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const characters = ids.flatMap((id) => getCachedCharacter(id) ?? []);

  if (missing.length === 0) return { status: 'ready', characters, retry };

  if (failed?.key === missingKey && failed.attempt === attempt) {
    return { status: 'error', message: LOAD_ERROR, characters: [], retry };
  }

  // Keep showing the favorites already known while the missing ones load.
  return { status: 'loading', characters, retry };
}
