import { useId, type ReactNode } from 'react';
import styles from './EpisodesFrame.module.css';

interface EpisodesFrameProps {
  meta: string;
  /** Header action next to the title (the copy-link button once a pair is loaded). */
  action?: ReactNode;
  children: ReactNode;
}

/** Labelled "Episodes" region shared by the loaded view and its Suspense fallback. */
export function EpisodesFrame({ meta, action, children }: EpisodesFrameProps) {
  const titleId = useId();

  return (
    <section className={styles.root} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.meta} title={meta}>
            {meta}
          </p>
          {/* Focusable by script only: the jump-to-episodes shortcut moves focus here. */}
          <h2 id={titleId} className={styles.title} tabIndex={-1}>
            Episodes
          </h2>
        </div>
        {/* Shorter than the title block, so having an action or not never changes the height. */}
        {action ? <div className={styles.action}>{action}</div> : null}
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
