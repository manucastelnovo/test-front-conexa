import Image from 'next/image';
import type { Character } from '@/shared/types';
import { FavoriteButton } from './FavoriteButton';
import styles from './FavoritesList.module.css';

type Slot = 1 | 2;

interface FavoritesListProps {
  characters: Character[];
  selectedIds: { c1: number | null; c2: number | null };
  onUse: (slot: Slot, character: Character) => void;
  onRemove: (character: Character) => void;
}

export function FavoritesList({ characters, selectedIds, onUse, onRemove }: FavoritesListProps) {
  const isTaken = (id: number) => id === selectedIds.c1 || id === selectedIds.c2;

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolls when long, so it must be keyboard-focusable (axe scrollable-region-focusable).
    <ul className={styles.list} aria-label="Favorite characters" tabIndex={0}>
      {characters.map((character) => (
        <li key={character.id} className={styles.item}>
          <Image className={styles.avatar} src={character.image} alt="" width={28} height={28} />
          <span className={styles.name} title={character.name}>
            {character.name}
          </span>
          {([1, 2] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              className={styles.use}
              data-slot={slot}
              aria-label={`Use as #${slot}`}
              disabled={isTaken(character.id)}
              onClick={() => onUse(slot, character)}
            >
              {`#${slot}`}
            </button>
          ))}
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
