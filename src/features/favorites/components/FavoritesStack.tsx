'use client';

import { ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import type { Character } from '@/shared/types';
import { FavoritesList } from './FavoritesList';
import styles from './FavoritesStack.module.css';

type Slot = 1 | 2;

/** The deck never shows more than this many layers, however many favorites there are. */
export const MAX_STACK_LAYERS = 3;

/**
 * Each card keeps the tone it got when it was added, cycling through this list, so a new
 * favorite always lands in a different color and the older ones visibly move back.
 * Lime and coral are left out on purpose: they mean Character #1 and #2.
 */
const CARD_TONES = ['paper', 'lilac', 'mint'] as const;

interface FavoritesStackProps {
  /** Newest first: the first one is the card on top of the deck. */
  characters: Character[];
  selectedIds: { c1: number | null; c2: number | null };
  onUse: (slot: Slot, character: Character) => void;
  onRemove: (character: Character) => void;
}

/**
 * Remembers which card just landed on top (a favorite that was not there before), so only that
 * card plays the "dealt" animation. Derived during render from the previous ids, as React
 * recommends for state that depends on how props changed.
 */
function useEnteringId(characters: Character[]): number | null {
  const key = characters.map(({ id }) => id).join(',');
  const topId = characters[0]?.id ?? null;
  const [tracked, setTracked] = useState<{ key: string; entering: number | null }>({
    key,
    entering: topId,
  });
  if (tracked.key !== key) {
    const before = new Set(tracked.key.split(',').map(Number));
    setTracked({ key, entering: topId !== null && !before.has(topId) ? topId : null });
  }
  return tracked.entering;
}

/**
 * Favorites as a deck of cards piled on the z axis. The deck is a toggle: it opens the full,
 * interactive list in a popover (closed with Escape, an outside click, or after picking).
 */
export function FavoritesStack({ characters, selectedIds, onUse, onRemove }: FavoritesStackProps) {
  const [expanded, setExpanded] = useState(false);
  const popoverId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const enteringId = useEnteringId(characters);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setExpanded(false);
      toggleRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [expanded]);

  const layers = characters.slice(0, MAX_STACK_LAYERS);
  const hiddenCount = characters.length - layers.length;
  if (layers.length === 0) return null;

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={toggleRef}
        type="button"
        className={styles.deck}
        aria-expanded={expanded}
        aria-controls={popoverId}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="visually-hidden">Show favorites:</span>
        {/* Keyed by id: a card keeps its DOM node, so moving back is a CSS transition. */}
        {layers.map((character, depth) => {
          // Position in the order favorites were added (oldest = 0).
          const addedIndex = characters.length - 1 - depth;
          const isTop = depth === 0;
          return (
            <span
              key={character.id}
              className={styles.card}
              data-depth={depth}
              data-tone={CARD_TONES[addedIndex % CARD_TONES.length]}
              data-entering={character.id === enteringId || undefined}
              aria-hidden={isTop ? undefined : true}
            >
              <Image className={styles.avatar} src={character.image} alt="" width={30} height={30} />
              <span className={styles.name}>{character.name}</span>
              {isTop && hiddenCount > 0 ? (
                <span className={styles.more}>{`+${hiddenCount}`}</span>
              ) : null}
              {isTop ? (
                <ChevronDown className={styles.chevron} size={16} strokeWidth={1.5} aria-hidden="true" />
              ) : null}
            </span>
          );
        })}
      </button>

      <div id={popoverId} className={styles.popover} hidden={!expanded}>
        <FavoritesList
          characters={characters}
          selectedIds={selectedIds}
          onUse={(slot, character) => {
            onUse(slot, character);
            setExpanded(false);
          }}
          onRemove={onRemove}
        />
      </div>
    </div>
  );
}
