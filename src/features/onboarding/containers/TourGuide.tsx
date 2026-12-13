'use client';

import { useEffect, useRef } from 'react';
import { useSelectedCharacters } from '@/features/selection';
import { SECTION_IDS } from '@/shared/constants/sections';
import { isForward, tourStep, type TourStep } from '../domain/tourStep';
import { useOnboardingStore, useTourActive } from '../store/useOnboardingStore';

/** Stacked layout: the same breakpoint under which the section jump button shows. */
const NARROW_VIEWPORT = '(max-width: 1023px)';

/** Brings a section to the top without moving focus (the user just clicked a card). */
function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

/**
 * First-visit tour, client container with no UI of its own (the hint lives on the cards). It
 * follows the optimistic selection, so it reacts on the click: after Character #1 it brings
 * Character #2 into view on stacked layouts, and after both it scrolls to the episodes and ends
 * the tour for good. Deselecting only moves the hint back. Arriving with a full pair (a shared
 * link) ends the tour silently.
 */
export function TourGuide() {
  const active = useTourActive();
  const complete = useOnboardingStore((state) => state.complete);
  const { selection } = useSelectedCharacters();
  const step = tourStep(selection);
  // The step seen last while the tour was active: null until the first observation.
  const seen = useRef<TourStep | null>(null);

  useEffect(() => {
    if (!active) return;
    const previous = seen.current;
    seen.current = step;

    if (previous === null) {
      if (step === 'done') complete();
      return;
    }
    if (!isForward(previous, step)) return;

    if (step === 'done') {
      scrollToSection(SECTION_IDS.episodes);
      complete();
    } else if (window.matchMedia(NARROW_VIEWPORT).matches) {
      scrollToSection(SECTION_IDS.second);
    }
  }, [active, step, complete]);

  return null;
}
