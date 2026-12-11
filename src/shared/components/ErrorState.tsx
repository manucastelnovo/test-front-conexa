import { RotateCcw } from 'lucide-react';
import styles from './ErrorState.module.css';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
}

export function ErrorState({ message, onRetry, retryLabel = 'Retry' }: ErrorStateProps) {
  return (
    <div className={styles.root} role="alert">
      <p className={styles.label}>Error · Request failed</p>
      <p className={styles.message}>{message}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
        {retryLabel}
      </button>
    </div>
  );
}
