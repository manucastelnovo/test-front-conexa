import Link from 'next/link';
import { EmptyState } from '@/shared/components';
import styles from './not-found.module.css';

/** 404 for unknown routes: a way back to the comparator, in the same visual language. */
export default function NotFound() {
  return (
    <div className={styles.root}>
      <h1 className="visually-hidden">Page not found</h1>
      <EmptyState
        label="404 · Not found"
        message="This page is not in any known dimension."
        hint="The comparator lives on the home page."
        action={
          <Link href="/" className={styles.home}>
            Back to home
          </Link>
        }
      />
    </div>
  );
}
