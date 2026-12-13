import type { ReactNode } from 'react';
import type { Character } from '@/shared/types';
import styles from './CharacterList.module.css';

interface CharacterListProps {
  characters: Character[];
  label: string;
  /** `index` is the card's position on the page (0 = first), e.g. to load the first row eagerly. */
  renderCard: (character: Character, index: number) => ReactNode;
}

/** Grid of cards at their natural height: two per row, one when the column is narrow. */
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
