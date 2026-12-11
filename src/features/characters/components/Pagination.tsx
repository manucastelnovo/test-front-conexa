import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './Pagination.module.css';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Accessible name of the navigation landmark, e.g. "Character #1 pages". */
  label: string;
  disabled?: boolean;
}

export function Pagination({ page, totalPages, onPageChange, label, disabled = false }: PaginationProps) {
  return (
    <nav className={styles.root} aria-label={label}>
      <button
        type="button"
        className={styles.button}
        onClick={() => onPageChange(page - 1)}
        disabled={disabled || page <= 1}
      >
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        Previous
      </button>
      <p className={styles.status} aria-live="polite">
        {`Page ${page} of ${totalPages}`}
      </p>
      <button
        type="button"
        className={styles.button}
        onClick={() => onPageChange(page + 1)}
        disabled={disabled || page >= totalPages}
      >
        Next
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </nav>
  );
}
