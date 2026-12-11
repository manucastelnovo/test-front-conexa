import styles from './EmptyState.module.css';

interface EmptyStateProps {
  /** Short mono metadata label shown above the message. */
  label?: string;
  message: string;
  /** Optional secondary hint below the message. */
  hint?: string;
}

export function EmptyState({ label, message, hint }: EmptyStateProps) {
  return (
    <div className={styles.root} role="status">
      {label ? <p className={styles.label}>{label}</p> : null}
      <p className={styles.message}>{message}</p>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}
