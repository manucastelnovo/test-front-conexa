import styles from './Skeleton.module.css';

interface SkeletonProps {
  /** Announced to assistive technology while the section loads. */
  label: string;
  /** Number of placeholder blocks. */
  count?: number;
  variant?: 'card' | 'row' | 'chip' | 'column';
}

export function Skeleton({ label, count = 6, variant = 'card' }: SkeletonProps) {
  return (
    <div className={styles.root} data-variant={variant} role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className={styles.block} aria-hidden="true" />
      ))}
    </div>
  );
}
