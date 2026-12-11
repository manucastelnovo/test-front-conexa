import type { ReactNode } from 'react';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  /** Short mono label next to the logo mark (the product name itself is the page title). */
  label: string;
  /** Right-hand slot for global actions (e.g. the navigation menu button). */
  actions?: ReactNode;
}

/** Slim top bar: logo mark and label on the left, data source and global actions on the right. */
export function AppHeader({ label, actions }: AppHeaderProps) {
  return (
    <header className={styles.root}>
      <p className={styles.brand}>
        <span className={styles.logoMark} aria-hidden="true">
          <span data-tone="first" />
          <span data-tone="shared" />
          <span data-tone="shared" />
          <span data-tone="second" />
        </span>
        {label}
      </p>
      <div className={styles.end}>
        <p className={styles.source}>Data · rickandmortyapi.com</p>
        {actions}
      </div>
    </header>
  );
}
