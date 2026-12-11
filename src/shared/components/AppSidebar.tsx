'use client';

import { Star, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import styles from './AppSidebar.module.css';

interface AppSidebarProps {
  productName: string;
  /** Sidebar content: on small screens it moves into a toggleable drawer. */
  children: ReactNode;
}

function Logo({ productName }: { productName: string }) {
  return (
    <p className={styles.logo}>
      <span className={styles.logoMark} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      {productName}
    </p>
  );
}

/** Black Pastel Ops sidebar; below 768px it becomes a top bar with a drawer. */
export function AppSidebar({ productName, children }: AppSidebarProps) {
  const [open, setOpen] = useState(false);
  const drawerId = useId();

  return (
    <aside className={styles.root} aria-label="Sidebar">
      <div className={styles.bar}>
        <Logo productName={productName} />
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={drawerId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? (
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Star size={16} strokeWidth={1.5} aria-hidden="true" />
          )}
          Favorites
        </button>
      </div>
      <div id={drawerId} className={styles.drawer} data-open={open}>
        {children}
      </div>
      <p className={styles.footer}>Data · rickandmortyapi.com</p>
    </aside>
  );
}
