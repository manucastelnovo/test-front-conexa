import Image from 'next/image';
import { useId, type ReactNode } from 'react';
import { StatusBadge } from '@/shared/components';
import type { Character } from '@/shared/types';
import styles from './CharacterCard.module.css';

export type CardAccent = 'lime' | 'coral';

interface CharacterCardProps {
  character: Character;
  selected: boolean;
  onSelect: (character: Character) => void;
  /** Side color used when the card is selected (#1 lime, #2 coral). */
  accent?: CardAccent;
  /** When set, the card is disabled and this text explains why. */
  disabledReason?: string;
  /** Extra action rendered next to (never inside) the select button, e.g. a favorite toggle. */
  action?: ReactNode;
}

export function CharacterCard({
  character,
  selected,
  onSelect,
  accent = 'lime',
  disabledReason,
  action,
}: CharacterCardProps) {
  const id = useId();
  const nameId = `${id}-name`;
  const metaId = `${id}-meta`;
  const reasonId = `${id}-reason`;
  const disabled = Boolean(disabledReason);

  return (
    <div
      className={styles.root}
      data-accent={accent}
      data-selected={selected}
      data-disabled={disabled}
    >
      <button
        type="button"
        className={styles.select}
        aria-pressed={selected}
        aria-labelledby={nameId}
        aria-describedby={disabled ? `${metaId} ${reasonId}` : metaId}
        disabled={disabled}
        onClick={() => onSelect(character)}
      >
        <Image
          className={styles.image}
          src={character.image}
          alt={character.name}
          width={96}
          height={96}
        />
        <span className={styles.body}>
          <span id={nameId} className={styles.name}>
            {character.name}
          </span>
          <span id={metaId} className={styles.meta}>
            <StatusBadge status={character.status} />
            {` - ${character.species}`}
          </span>
          {disabled ? (
            <span id={reasonId} className={styles.tag}>
              {disabledReason}
            </span>
          ) : null}
          {selected ? <span className={styles.tag}>Selected</span> : null}
        </span>
      </button>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
