'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { JumpSection } from '@/shared/constants/sections';
import styles from './SectionJumpButton.module.css';

interface SectionJumpButtonProps {
  /** Sections in page order. The button always points to the one after the current section. */
  sections: readonly JumpSection[];
}

/**
 * A horizontal band through the middle of the viewport: the section crossing it is the one the
 * user is looking at. Thin, but never thinner than the gaps between sections.
 */
const MIDLINE_ROOT_MARGIN = '-50% 0px -49% 0px';

const subscribeNothing = () => () => {};

/** False on the server and during hydration, true once the client has taken over. */
function useIsClient() {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

/**
 * Floating shortcut for stacked (narrow) layouts, where the sections are long and far apart.
 * It cycles: Character #1 → Character #2 → Episodes → back to Character #1. The media query that
 * limits it to narrow screens lives in CSS.
 */
export function SectionJumpButton({ sections }: SectionJumpButtonProps) {
  const isClient = useIsClient();
  // Above the first section (the page intro) counts as being on it: the next stop is the second.
  const [current, setCurrent] = useState(0);

  // Props from the server arrive as a new array after every navigation: observe by ids instead.
  const ids = sections.map(({ id }) => id).join(' ');

  useEffect(() => {
    const targets = ids.split(' ').map((id) => document.getElementById(id));
    if (targets.every((target) => target === null)) return;

    const crossing = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target);
          else crossing.delete(entry.target);
        }
        const index = targets.findIndex((target) => target !== null && crossing.has(target));
        // In a gap between sections nothing crosses the midline: keep the last known section.
        if (index !== -1) setCurrent(index);
      },
      { rootMargin: MIDLINE_ROOT_MARGIN },
    );
    for (const target of targets) if (target) observer.observe(target);
    return () => observer.disconnect();
  }, [ids]);

  const nextIndex = sections.length === 0 ? -1 : (current + 1) % sections.length;
  const next = sections[nextIndex];
  if (!next) return null;
  const direction = nextIndex > current ? 'down' : 'up';
  const Arrow = direction === 'down' ? ArrowDown : ArrowUp;

  const jump = () => {
    const target = document.getElementById(next.id);
    if (!target) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    // Keyboard and screen reader users land on the section title, not where they were.
    target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={styles.root}
      data-visible={isClient}
      data-direction={direction}
      aria-label={next.ariaLabel}
      // Mounted from the server render (nothing shifts) but inert until hydration.
      aria-hidden={!isClient}
      tabIndex={isClient ? 0 : -1}
      onClick={jump}
    >
      {next.label}
      <span className={styles.icon} aria-hidden="true">
        <Arrow size={16} strokeWidth={1.5} />
      </span>
    </button>
  );
}
