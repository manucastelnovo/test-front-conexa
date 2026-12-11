import { useId, type ReactNode, type Ref } from 'react';
import { slotAccent, type Slot } from '@/shared/types';
import styles from './CharacterSectionFrame.module.css';

interface CharacterSectionFrameProps {
  slot: Slot;
  /** Mono metadata shown next to the title. */
  meta: string;
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** Labelled region shared by the loaded section and its Suspense fallback, so the layout never jumps. */
export function CharacterSectionFrame({ slot, meta, children, ref }: CharacterSectionFrameProps) {
  const titleId = useId();

  return (
    <section ref={ref} className={styles.root} aria-labelledby={titleId} data-accent={slotAccent(slot)}>
      <header className={styles.header}>
        <p className={styles.meta}>
          <span className={styles.dot} aria-hidden="true" />
          {/* One line: a long character name ellipsizes instead of growing the header. */}
          <span className={styles.metaText}>{`0${slot} · ${meta}`}</span>
        </p>
        {/* Focusable by script only: the section jump shortcut moves focus here. */}
        <h2 id={titleId} className={styles.title} tabIndex={-1}>
          {`Character #${slot}`}
        </h2>
      </header>
      {children}
    </section>
  );
}
