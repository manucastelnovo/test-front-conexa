import Image from 'next/image';
import { useId, type ReactNode } from 'react';
import { StatusBadge } from '@/shared/components';
import type { Character, SlotAccent } from '@/shared/types';
import styles from './CharacterCard.module.css';

interface CharacterCardProps {
  character: Character;
  selected: boolean;
  onSelect: (character: Character) => void;
  /** Side color used when the card is selected (`--po-first` / `--po-second`). */
  accent?: SlotAccent;
  /** When set, the card is disabled and this text explains why. */
  disabledReason?: string;
  /** Extra action rendered next to (never inside) the select button, e.g. a favorite toggle. */
  action?: ReactNode;
  /** Above the fold on load (first cards of a page): skip lazy loading and fetch it first. */
  eager?: boolean;
}

export function CharacterCard({
  character,
  selected,
  onSelect,
  accent = 'first',
  disabledReason,
  action,
  eager = false,
}: CharacterCardProps) {
  const id = useId();
  const metaId = `${id}-meta`;
  const reasonId = `${id}-reason`;
  const disabled = Boolean(disabledReason);

  // "Stretched button" card: the button holds only the name (its accessible name matches its
  // visible label, WCAG 2.5.3) and its ::after overlay makes the whole card clickable.
  return (
    <div
      className={styles.root}
      data-accent={accent}
      data-selected={selected}
      data-disabled={disabled}
    >
      {/* Decorative: the name is already the button's label right next to it. */}
      <Image
        className={styles.image}
        src={character.image}
        alt=""
        width={96}
        height={96}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
      />
      <div className={styles.body}>
        <button
          type="button"
          className={styles.select}
          aria-pressed={selected}
          aria-describedby={disabled ? `${metaId} ${reasonId}` : metaId}
          disabled={disabled}
          onClick={() => onSelect(character)}
        >
          {/* One line, so every card has the same height; the full name stays in the DOM and tooltip. */}
          <span className={styles.name} title={character.name}>
            {character.name}
          </span>
        </button>
        <span id={metaId} className={styles.meta}>
          <StatusBadge status={character.status} />
          {` - ${character.species}`}
        </span>
        {/* Always rendered: the slot keeps its space, so selecting never reflows the card. */}
        <span id={disabled ? reasonId : undefined} className={styles.tag}>
          {disabledReason ?? (selected ? 'Selected' : null)}
        </span>
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
