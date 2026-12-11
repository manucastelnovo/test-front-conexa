'use client';

import { useId } from 'react';
import { useSelectedCharacters } from '@/features/selection';
import type { CharacterRepository } from '@/services/repository';
import { ErrorState, Skeleton } from '@/shared/components';
import { FavoritesList } from '../components/FavoritesList';
import { useFavoriteCharacters } from '../hooks/useFavoriteCharacters';
import { useFavoritesHydrated, useFavoritesStore } from '../store/useFavoritesStore';
import styles from './FavoritesPanel.module.css';

interface FavoritesPanelProps {
  /** Injected in tests; defaults to the production repository inside the hook. */
  repository?: CharacterRepository;
}

const NO_IDS: number[] = [];

/** Horizontal favorites rail: favorites from localStorage, resolved through the repository. */
export function FavoritesPanel({ repository }: FavoritesPanelProps) {
  const titleId = useId();
  const hydrated = useFavoritesHydrated();
  const storedIds = useFavoritesStore((state) => state.characterIds);
  const toggle = useFavoritesStore((state) => state.toggle);
  const { selection, select } = useSelectedCharacters();

  // Before hydration nothing from localStorage is rendered, so server and client HTML match.
  const ids = hydrated ? storedIds : NO_IDS;
  const favorites = useFavoriteCharacters(ids, repository);

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Favorites
        </h2>
        {hydrated ? <span className={styles.count}>{String(ids.length).padStart(2, '0')}</span> : null}
      </header>

      {!hydrated ? null : ids.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No favorites yet.</p>
          <p className={styles.emptyHint}>Tap the star on a character card to keep it here.</p>
        </div>
      ) : favorites.status === 'error' ? (
        <ErrorState message={favorites.message} onRetry={favorites.retry} />
      ) : favorites.characters.length === 0 ? (
        <Skeleton label="Loading favorites" count={Math.min(ids.length, 4)} variant="row" />
      ) : (
        <FavoritesList
          characters={favorites.characters}
          selectedIds={{ c1: selection.c1, c2: selection.c2 }}
          onUse={(slot, character) => select(slot, character.id)}
          onRemove={(character) => toggle(character.id)}
        />
      )}
    </section>
  );
}
