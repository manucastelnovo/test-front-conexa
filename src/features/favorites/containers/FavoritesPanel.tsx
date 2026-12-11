'use client';

import { useId } from 'react';
import { useSelectedCharacters } from '@/features/selection';
import type { CharacterRepository } from '@/services';
import { ErrorState, Skeleton } from '@/shared/components';
import { slotKey } from '@/shared/types';
import { FavoritesStack } from '../components/FavoritesStack';
import { useFavoriteCharacters } from '../hooks/useFavoriteCharacters';
import { useFavoritesHydrated, useFavoritesStore } from '../store/useFavoritesStore';
import styles from './FavoritesPanel.module.css';

interface FavoritesPanelProps {
  /** Injected in tests; defaults to the production repository inside the hook. */
  repository?: CharacterRepository;
}

const NO_IDS: number[] = [];

/** Favorites deck: favorites from localStorage, resolved through the repository. */
export function FavoritesPanel({ repository }: FavoritesPanelProps) {
  const titleId = useId();
  const hydrated = useFavoritesHydrated();
  const storedIds = useFavoritesStore((state) => state.characterIds);
  const toggle = useFavoritesStore((state) => state.toggle);
  const { selection, select, clear } = useSelectedCharacters();

  // Before hydration nothing from localStorage is rendered, so server and client HTML match.
  const ids = hydrated ? storedIds : NO_IDS;
  const favorites = useFavoriteCharacters(ids, repository);
  // The store appends, so the last id is the newest favorite: it goes on top of the deck.
  const newestFirst = [...favorites.characters].reverse();

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Favorites
        </h2>
        {/* Before hydration the count keeps its width hidden, so the label never slides over. */}
        <span className={styles.count} data-hydrated={hydrated} aria-hidden={!hydrated}>
          {String(ids.length).padStart(2, '0')}
        </span>
      </header>

      {/* The pre-hydration skeleton holds the same slot as every other state. */}
      {!hydrated ? (
        <Skeleton label="Loading favorites" count={1} variant="chip" />
      ) : ids.length === 0 ? (
        <p className={styles.empty}>
          <span className={styles.emptyTitle}>No favorites yet.</span>{' '}
          <span className={styles.emptyHint}>Star a card to pin it here.</span>
        </p>
      ) : favorites.status === 'error' ? (
        <ErrorState message={favorites.message} onRetry={favorites.retry} variant="inline" />
      ) : favorites.characters.length === 0 ? (
        <Skeleton label="Loading favorites" count={1} variant="chip" />
      ) : (
        <FavoritesStack
          characters={newestFirst}
          selectedIds={selection}
          onUse={(slot, character) =>
            selection[slotKey(slot)] === character.id ? clear(slot) : select(slot, character.id)
          }
          onRemove={(character) => toggle(character.id)}
        />
      )}
    </section>
  );
}
