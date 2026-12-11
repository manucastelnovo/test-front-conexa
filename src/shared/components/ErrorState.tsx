import { RotateCcw, X } from 'lucide-react';
import styles from './ErrorState.module.css';

interface ErrorStateProps {
  message: string;
  /** Called by the action button: a retry unless `actionLabel` names another way out. */
  onRetry: () => void;
  /** Replaces the default "Retry" action, e.g. when retrying cannot help ("Clear selection"). */
  actionLabel?: string;
}

export function ErrorState({ message, onRetry, actionLabel }: ErrorStateProps) {
  const Icon = actionLabel ? X : RotateCcw;

  return (
    <div className={styles.root} role="alert">
      <p className={styles.label}>Error · Request failed</p>
      <p className={styles.message}>{message}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
        {actionLabel ?? 'Retry'}
      </button>
    </div>
  );
}
