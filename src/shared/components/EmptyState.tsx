import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  /** Short mono metadata label shown above the message. */
  label?: string;
  message: string;
  /** Optional secondary hint below the message. */
  hint?: string;
  /** Optional way out, e.g. a button that goes back to a valid state. */
  action?: ReactNode;
}

export function EmptyState({ label, message, hint, action }: EmptyStateProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: <output> only allows phrasing content, and this holds paragraphs.
    <div className={styles.root} role="status">
      {label ? <p className={styles.label}>{label}</p> : null}
      <p className={styles.message}>{message}</p>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
