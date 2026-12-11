import type { ReactNode } from 'react';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  productName: string;
  /** One-line hint under the brand. */
  tagline?: string;
  /** Right-hand slot for global actions (e.g. the navigation menu button). */
  actions?: ReactNode;
}

/** Slim top bar: brand on the left, data source and global actions on the right. */
export function AppHeader({ productName, tagline, actions }: AppHeaderProps) {
  return (
    <header className={styles.root}>
      <div className={styles.brand}>
        <p className={styles.logo}>
          <span className={styles.logoMark} aria-hidden="true">
            <span data-tone="first" />
            <span data-tone="shared" />
            <span data-tone="shared" />
            <span data-tone="second" />
          </span>
          {productName}
        </p>
        {tagline ? <p className={styles.tagline}>{tagline}</p> : null}
      </div>
      <div className={styles.end}>
        <p className={styles.source}>Data · rickandmortyapi.com</p>
        {actions}
      </div>
    </header>
  );
}
