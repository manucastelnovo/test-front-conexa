'use client';

import { useSelectedCharacters } from '@/features/selection';
import type { Slot } from '@/shared/types';
import { tourStep } from '../domain/tourStep';
import { useTourActive } from '../store/useOnboardingStore';

/** True when the tour is waiting for a pick in this column (it follows the optimistic selection). */
export function useTourHint(slot: Slot): boolean {
  const active = useTourActive();
  const { selection } = useSelectedCharacters();
  const step = tourStep(selection);
  return active && step === (slot === 1 ? 'first' : 'second');
}
