import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { useHydrated } from '@/shared/hooks/useHydrated';

export const ONBOARDING_STORAGE_KEY = 'rm-onboarding-v1';
const ONBOARDING_STORAGE_VERSION = 1;

export interface OnboardingState {
  /** True once the first-visit tour ended (both characters picked): it never shows again. */
  completed: boolean;
  complete: () => void;
}

type PersistedOnboarding = Pick<OnboardingState, 'completed'>;

/** No localStorage on the server: a no-op storage keeps `store.persist` available during SSR. */
const serverStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      completed: false,
      complete: () => set({ completed: true }),
    }),
    {
      name: ONBOARDING_STORAGE_KEY,
      version: ONBOARDING_STORAGE_VERSION,
      storage: createJSONStorage<PersistedOnboarding>(() =>
        typeof window === 'undefined' ? serverStorage : window.localStorage,
      ),
      partialize: ({ completed }): PersistedOnboarding => ({ completed }),
      // Rehydrated after mount by `useOnboardingHydrated`, so SSR and the first client render match.
      skipHydration: true,
    },
  ),
);

/** True once the tour state was read from localStorage (always false on the server). */
export function useOnboardingHydrated(): boolean {
  return useHydrated(useOnboardingStore.persist);
}

/** The tour runs only on the client, after hydration, until it is completed. */
export function useTourActive(): boolean {
  const hydrated = useOnboardingHydrated();
  const completed = useOnboardingStore((state) => state.completed);
  return hydrated && !completed;
}
