'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import {
  FavoriteButton,
  rememberCharacters,
  useFavoritesHydrated,
  useFavoritesStore,
} from '@/features/favorites';
import { hintTargetId, useTourHint } from '@/features/onboarding';
import { useSelectedCharacters } from '@/features/selection';
import { EmptyState, ErrorState } from '@/shared/components';
import { slotAccent, slotKey, type Character, type Slot } from '@/shared/types';
import type { CharacterPageResult } from '../loaders/loadCharacterPage';
import { CharacterCard } from '../components/CharacterCard';
import { CharacterList } from '../components/CharacterList';
import { CharacterSectionFrame } from '../components/CharacterSectionFrame';
import { Pagination } from '../components/Pagination';
import styles from './CharacterSection.module.css';

/**
 * Cards whose photo loads eagerly: the first row of the grid, visible without scrolling (one of
 * them is the page's LCP element when its photo is not cached). The rest stay lazy.
 */
const ABOVE_THE_FOLD_CARDS = 2;

interface CharacterSectionProps {
  slot: Slot;
  result: CharacterPageResult;
}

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
  const { selection, isPaging, select, clear, setPage } = useSelectedCharacters();
  const favoritesHydrated = useFavoritesHydrated();
  const favoriteIds = useFavoritesStore((state) => state.characterIds);
  const toggleFavorite = useFavoritesStore((state) => state.toggle);

  const otherSlot: Slot = slot === 1 ? 2 : 1;
  const selectedId = selection[slotKey(slot)];
  const otherId = selection[slotKey(otherSlot)];
  const accent = slotAccent(slot);
  // First-visit tour: while it waits for this column, its first selectable card is suggested.
  const hinting = useTourHint(slot);
  const hintId =
    hinting && result.status === 'ready'
      ? hintTargetId(
          result.data.items.map((character) => character.id),
          otherId,
        )
      : null;

  const handleSelect = (character: Character) => {
    if (character.id === selectedId) clear(slot);
    else select(slot, character.id);
  };

  const meta = headerMeta(selectedId, result);

  // Next/Previous sit below ten cards. When the column top has scrolled away, bring it back so the
  // new page is read from its first card. The first render and a column already in view stay put.
  const sectionRef = useRef<HTMLElement>(null);
  const page = result.status === 'ready' ? result.data.page : null;
  const shownPage = useRef(page);
  useEffect(() => {
    if (page === shownPage.current) return;
    shownPage.current = page;
    const section = sectionRef.current;
    if (!section || section.getBoundingClientRect().top >= 0) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [page]);

  return (
    <CharacterSectionFrame ref={sectionRef} slot={slot} meta={meta}>
      <div className={styles.body} data-pending={isPaging} aria-busy={isPaging}>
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
                  disabled={isPaging}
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
              renderCard={(character, index) => (
                <CharacterCard
                  character={character}
                  eager={index < ABOVE_THE_FOLD_CARDS}
                  accent={accent}
                  selected={character.id === selectedId}
                  disabledReason={
                    character.id === otherId ? `Already selected as Character #${otherSlot}` : undefined
                  }
                  onSelect={handleSelect}
                  hint={character.id === hintId}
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
              disabled={isPaging}
            />
          </>
        )}
      </div>
    </CharacterSectionFrame>
  );
}
