import Image from 'next/image';
import type { Selection } from '@/features/selection';
import { slotKey, type Character, type Slot } from '@/shared/types';
import { FavoriteButton } from './FavoriteButton';
import styles from './FavoritesList.module.css';

interface FavoritesListProps {
  characters: Character[];
  selectedIds: Pick<Selection, 'c1' | 'c2'>;
  /** Selects the character on `slot`, or clears `slot` when it already holds it. */
  onUse: (slot: Slot, character: Character) => void;
  onRemove: (character: Character) => void;
}

export function FavoritesList({ characters, selectedIds, onUse, onRemove }: FavoritesListProps) {
  const slotOf = (id: number): Slot | null =>
    ([1, 2] as const).find((slot) => selectedIds[slotKey(slot)] === id) ?? null;

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolls when long, so it must be keyboard-focusable (axe scrollable-region-focusable).
    <ul className={styles.list} aria-label="Favorite characters" tabIndex={0}>
      {characters.map((character) => (
        <li key={character.id} className={styles.item}>
          <Image className={styles.avatar} src={character.image} alt="" width={28} height={28} />
          <span className={styles.name} title={character.name}>
            {character.name}
          </span>
          {([1, 2] as const).map((slot) => {
            const selectedSlot = slotOf(character.id);
            const pressed = selectedSlot === slot;
            // Already on the other side: the same character cannot be on both.
            const blocked = selectedSlot !== null && !pressed;
            return (
              <button
                key={slot}
                type="button"
                className={styles.use}
                data-slot={slot}
                aria-label={`Use ${character.name} as Character #${slot}`}
                aria-pressed={pressed}
                disabled={blocked}
                title={
                  pressed
                    ? `Selected as Character #${slot}`
                    : blocked
                      ? `Already selected as Character #${selectedSlot}`
                      : `Use as Character #${slot}`
                }
                onClick={() => onUse(slot, character)}
              >
                {`#${slot}`}
              </button>
            );
          })}
          <FavoriteButton
            characterName={character.name}
            isFavorite
            onToggle={() => onRemove(character)}
          />
        </li>
      ))}
    </ul>
  );
}
