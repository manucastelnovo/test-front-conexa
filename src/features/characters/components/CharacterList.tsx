import type { ReactNode } from 'react';
import type { Character } from '@/shared/types';
import styles from './CharacterList.module.css';

interface CharacterListProps {
  characters: Character[];
  label: string;
  renderCard: (character: Character) => ReactNode;
}

/** Two-column grid of cards inside a fixed-height, internally scrolling area. */
export function CharacterList({ characters, label, renderCard }: CharacterListProps) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {characters.map((character) => (
        <li key={character.id} className={styles.item}>
          {renderCard(character)}
        </li>
      ))}
    </ul>
  );
}
