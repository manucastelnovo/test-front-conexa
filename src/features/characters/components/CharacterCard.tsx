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
  /** First-visit tour: this is the suggested pick (role tint, pulsing ring, "Click to select" in the tag slot). */
  hint?: boolean;
  /** Load the photo right away instead of lazily: for cards visible without scrolling. */
  eager?: boolean;
}

export function CharacterCard({
  character,
  selected,
  onSelect,
  accent = 'first',
  disabledReason,
  action,
  hint = false,
  eager = false,
}: CharacterCardProps) {
  const id = useId();
  const metaId = `${id}-meta`;
  const reasonId = `${id}-reason`;
  const hintId = `${id}-hint`;
  const disabled = Boolean(disabledReason);
  // The tour only suggests a card that can be picked and is not picked yet.
  const showHint = hint && !disabled && !selected;
  const describedBy = [metaId, disabled ? reasonId : null, showHint ? hintId : null]
    .filter(Boolean)
    .join(' ');

  // "Stretched button" card: the button holds only the name (its accessible name matches its
  // visible label, WCAG 2.5.3) and its ::after overlay makes the whole card clickable.
  return (
    <div
      className={styles.root}
      data-accent={accent}
      data-selected={selected}
      data-disabled={disabled}
      data-hint={showHint}
    >
      {/* Decorative: the name is already the button's label right next to it. */}
      <Image
        className={styles.image}
        src={character.image}
        alt=""
        width={96}
        height={96}
        loading={eager ? 'eager' : 'lazy'}
      />
      <div className={styles.body}>
        <button
          type="button"
          className={styles.select}
          aria-pressed={selected}
          aria-describedby={describedBy}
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
          {showHint ? (
            <>
              {/* Same look as "Selected". Visual cue only: the button's name stays the character name. */}
              <span aria-hidden="true">
                <span className={styles.hintPointer}>Click to select</span>
                <span className={styles.hintTouch}>Tap to select</span>
              </span>
              <span id={hintId} className="visually-hidden">
                Suggested pick to start the comparison
              </span>
            </>
          ) : null}
        </span>
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
