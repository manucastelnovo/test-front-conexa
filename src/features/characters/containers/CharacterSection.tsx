'use client';

import { useRouter } from 'next/navigation';
import {
  FavoriteButton,
  rememberCharacters,
  useFavoritesHydrated,
  useFavoritesStore,
} from '@/features/favorites';
import { useSelectedCharacters, type Slot } from '@/features/selection';
import { EmptyState, ErrorState } from '@/shared/components';
import type { Character } from '@/shared/types';
import type { CharacterPageResult } from '../loaders/loadCharacterPage';
import { CharacterCard } from '../components/CharacterCard';
import { CharacterList } from '../components/CharacterList';
import { CharacterSectionFrame } from '../components/CharacterSectionFrame';
import { Pagination } from '../components/Pagination';
import styles from './CharacterSection.module.css';

interface CharacterSectionProps {
  slot: Slot;
  result: CharacterPageResult;
}

/** Client container: wires one character column to the URL selection and pagination. */
export function CharacterSection({ slot, result }: CharacterSectionProps) {
  const router = useRouter();
  const { selection, isPending, select, clear, setPage } = useSelectedCharacters();
  const favoritesHydrated = useFavoritesHydrated();
  const favoriteIds = useFavoritesStore((state) => state.characterIds);
  const toggleFavorite = useFavoritesStore((state) => state.toggle);

  const otherSlot: Slot = slot === 1 ? 2 : 1;
  const selectedId = slot === 1 ? selection.c1 : selection.c2;
  const otherId = slot === 1 ? selection.c2 : selection.c1;
  const accent = slot === 1 ? 'first' : 'second';

  const handleSelect = (character: Character) => {
    if (character.id === selectedId) clear(slot);
    else select(slot, character.id);
  };

  const meta = selectedId === null ? 'None selected' : `ID ${selectedId} selected`;

  return (
    <CharacterSectionFrame slot={slot} accent={accent} meta={meta}>
      <div className={styles.body} data-pending={isPending} aria-busy={isPending}>
        {result.status === 'error' ? (
          <ErrorState message={result.message} onRetry={() => router.refresh()} />
        ) : result.data.items.length === 0 ? (
          <EmptyState
            label={`Empty page · Page ${result.data.page} of ${result.data.totalPages}`}
            message="No characters on this page."
            hint={result.data.page > 1 ? 'This page is past the last one.' : undefined}
            action={
              result.data.page > 1 ? (
                <button
                  type="button"
                  className={styles.firstPage}
                  onClick={() => setPage(slot, 1)}
                  disabled={isPending}
                >
                  Go to first page
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <CharacterList
              characters={result.data.items}
              label={`Character #${slot} options`}
              renderCard={(character) => (
                <CharacterCard
                  character={character}
                  accent={accent}
                  selected={character.id === selectedId}
                  disabledReason={
                    character.id === otherId ? `Already selected as Character #${otherSlot}` : undefined
                  }
                  onSelect={handleSelect}
                  action={
                    <FavoriteButton
                      characterName={character.name}
                      isFavorite={favoritesHydrated && favoriteIds.includes(character.id)}
                      onToggle={() => {
                        // The card already has the details: the favorites deck needs no request.
                        rememberCharacters([character]);
                        toggleFavorite(character.id);
                      }}
                      disabled={!favoritesHydrated}
                    />
                  }
                />
              )}
            />
            <Pagination
              label={`Character #${slot} pages`}
              page={result.data.page}
              totalPages={result.data.totalPages}
              onPageChange={(page) => setPage(slot, page)}
              disabled={isPending}
            />
          </>
        )}
      </div>
    </CharacterSectionFrame>
  );
}
