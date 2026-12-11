import type { ReactNode } from 'react';
import type { Character } from '@/shared/types';
import styles from './CharacterList.module.css';

interface CharacterListProps {
  characters: Character[];
  label: string;
  /** `index` is the position on the page, e.g. to load the first, above-the-fold images eagerly. */
  renderCard: (character: Character, index: number) => ReactNode;
}

/** Two-column grid of cards inside a fixed-height, internally scrolling area. */
export function CharacterList({ characters, label, renderCard }: CharacterListProps) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {characters.map((character, index) => (
        <li key={character.id} className={styles.item}>
          {renderCard(character, index)}
        </li>
      ))}
    </ul>
  );
}
