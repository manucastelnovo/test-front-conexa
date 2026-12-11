import { useId, type ReactNode } from 'react';
import type { CardAccent } from './CharacterCard';
import styles from './CharacterSectionFrame.module.css';

interface CharacterSectionFrameProps {
  slot: 1 | 2;
  accent: CardAccent;
  /** Mono metadata shown next to the title. */
  meta: string;
  children: ReactNode;
}

/** Labelled region shared by the loaded section and its Suspense fallback, so the layout never jumps. */
export function CharacterSectionFrame({ slot, accent, meta, children }: CharacterSectionFrameProps) {
  const titleId = useId();

  return (
    <section className={styles.root} aria-labelledby={titleId} data-accent={accent}>
      <header className={styles.header}>
        <p className={styles.meta}>
          <span className={styles.dot} aria-hidden="true" />
          {`0${slot} · ${meta}`}
        </p>
        <h2 id={titleId} className={styles.title}>
          {`Character #${slot}`}
        </h2>
      </header>
      {children}
    </section>
  );
}
