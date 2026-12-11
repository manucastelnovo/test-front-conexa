import { useId, type ReactNode } from 'react';
import styles from './EpisodesFrame.module.css';

interface EpisodesFrameProps {
  meta: string;
  children: ReactNode;
}

/** Labelled "Episodes" region shared by the loaded view and its Suspense fallback. */
export function EpisodesFrame({ meta, children }: EpisodesFrameProps) {
  const titleId = useId();

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.header}>
        <p className={styles.meta}>{meta}</p>
        {/* Focusable by script only: the jump-to-episodes shortcut moves focus here. */}
        <h2 id={titleId} className={styles.title} tabIndex={-1}>
          Episodes
        </h2>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
