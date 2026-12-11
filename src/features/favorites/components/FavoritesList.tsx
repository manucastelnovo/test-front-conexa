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
    // Scrolls horizontally, so it must be keyboard-focusable (axe: scrollable-region-focusable).
    <ul className={styles.list} aria-label="Favorite characters" tabIndex={0}>
      {characters.map((character) => (
        <li key={character.id} className={styles.item}>
          <div className={styles.identity}>
            <Image className={styles.avatar} src={character.image} alt="" width={36} height={36} />
            <div className={styles.text}>
              <p className={styles.name}>{character.name}</p>
              <p className={styles.meta}>{`${character.status} · ${character.species}`}</p>
            </div>
            <FavoriteButton
              characterName={character.name}
              isFavorite
              onToggle={() => onRemove(character)}
            />
          </div>
          <div className={styles.actions}>
            {([1, 2] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                className={styles.use}
                data-slot={slot}
                disabled={isTaken(character.id)}
                onClick={() => onUse(slot, character)}
              >
                {`Use as #${slot}`}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
