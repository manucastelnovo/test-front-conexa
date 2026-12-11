'use client';

import { useRouter } from 'next/navigation';
import {
  FavoriteButton,
  rememberCharacters,
  useFavoritesHydrated,
  useFavoritesStore,
} from '@/features/favorites';
import { useSelectedCharacters } from '@/features/selection';
import { EmptyState, ErrorState } from '@/shared/components';
import { slotAccent, slotKey, type Character, type Slot } from '@/shared/types';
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

/** Cards whose images are visible on load (the first row), fetched eagerly for a faster LCP. */
const EAGER_CARDS = 2;

/**
 * Mono header line: what this column holds. The name is only known when the selected card is on
 * the page being shown; otherwise the id is enough (the episodes matchup shows the full name).
 */
function headerMeta(selectedId: number | null, result: CharacterPageResult): string {
  if (selectedId === null) return 'Pick a character';
  const onPage =
    result.status === 'ready' ? result.data.items.find((character) => character.id === selectedId) : undefined;
  return onPage ? onPage.name : `#${selectedId} selected`;
}

/** Client container: wires one character column to the URL selection and pagination. */
export function CharacterSection({ slot, result }: CharacterSectionProps) {
  const router = useRouter();
  const { selection, isPending, select, clear, setPage } = useSelectedCharacters();
  const favoritesHydrated = useFavoritesHydrated();
  const favoriteIds = useFavoritesStore((state) => state.characterIds);
  const toggleFavorite = useFavoritesStore((state) => state.toggle);

  const otherSlot: Slot = slot === 1 ? 2 : 1;
  const selectedId = selection[slotKey(slot)];
  const otherId = selection[slotKey(otherSlot)];
  const accent = slotAccent(slot);

  const handleSelect = (character: Character) => {
    if (character.id === selectedId) clear(slot);
    else select(slot, character.id);
  };

  const meta = headerMeta(selectedId, result);

  return (
    <CharacterSectionFrame slot={slot} meta={meta}>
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
            {/* Keyed by page: a new page is a new list, so it starts scrolled to the top. */}
            <CharacterList
              key={result.data.page}
              characters={result.data.items}
              label={`Character #${slot} options`}
              renderCard={(character, index) => (
                <CharacterCard
                  character={character}
                  eager={index < EAGER_CARDS}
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
