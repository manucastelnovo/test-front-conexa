import type { ReactNode } from 'react';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  productName: string;
  /** Right-hand slot for global actions (e.g. the navigation menu button). */
  actions?: ReactNode;
}

/** Slim top bar: brand on the left, data source and global actions on the right. */
export function AppHeader({ productName, actions }: AppHeaderProps) {
  return (
    <header className={styles.root}>
      <p className={styles.logo}>
        <span className={styles.logoMark} aria-hidden="true">
          <span data-tone="lime" />
          <span data-tone="lilac" />
          <span data-tone="lilac" />
          <span data-tone="coral" />
        </span>
        {productName}
      </p>
      <div className={styles.end}>
        <p className={styles.source}>Data · rickandmortyapi.com</p>
        {actions}
      </div>
    </header>
  );
}
