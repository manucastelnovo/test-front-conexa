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
 * Back layers alternate these tones by the order favorites were added (oldest first), so the
 * color travels with its card: each new favorite pushes the previous tones one layer back.
 */
const LAYER_TONES = ['mint', 'lilac'] as const;

interface FavoritesStackProps {
  /** Newest first: the first one is the card on top of the deck. */
  characters: Character[];
  selectedIds: { c1: number | null; c2: number | null };
  onUse: (slot: Slot, character: Character) => void;
  onRemove: (character: Character) => void;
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
  const [top] = layers;
  const hiddenCount = characters.length - layers.length;
  if (!top) return null;

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={toggleRef}
        type="button"
        className={styles.deck}
        data-layers={layers.length}
        aria-expanded={expanded}
        aria-controls={popoverId}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="visually-hidden">Show favorites:</span>
        {/* Back layers first so the newest card paints on top. */}
        {layers
          .slice(1)
          .reverse()
          .map((character) => {
            const depth = layers.indexOf(character);
            return (
              <span
                key={character.id}
                className={styles.layer}
                data-depth={depth}
                data-tone={LAYER_TONES[(characters.length - 1 - depth) % LAYER_TONES.length]}
                aria-hidden="true"
              />
            );
          })}
        {/* Keyed by id: a new favorite remounts the top card, which plays its entrance. */}
        <span key={top.id} className={styles.card} data-depth={0}>
          <Image className={styles.avatar} src={top.image} alt="" width={28} height={28} />
          <span className={styles.name}>{top.name}</span>
          {hiddenCount > 0 ? <span className={styles.more}>{`+${hiddenCount}`}</span> : null}
          <ChevronDown
            className={styles.chevron}
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </span>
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
