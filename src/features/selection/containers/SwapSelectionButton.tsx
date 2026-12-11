'use client';

import { ArrowLeftRight } from 'lucide-react';
import { useSelectedCharacters } from '../hooks/useSelectedCharacters';
import styles from './SwapSelectionButton.module.css';

/** Round black button between both character columns: swaps #1 and #2 in the URL. */
export function SwapSelectionButton() {
  const { selection, swap, isPending } = useSelectedCharacters();
  const ready = selection.c1 !== null && selection.c2 !== null;

  return (
    <button
      type="button"
      className={styles.root}
      onClick={swap}
      disabled={!ready || isPending}
      aria-label="Swap Character #1 and Character #2"
      title={ready ? 'Swap Character #1 and Character #2' : 'Select both characters to swap them'}
    >
      <ArrowLeftRight size={18} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
