import { act, render } from '@testing-library/react';
import { loadCharacterPage, type CharacterPageResult } from '@/features/characters/loaders/loadCharacterPage';
import { CharacterSection } from '@/features/characters/containers/CharacterSection';
import { EpisodesPanel } from '@/features/episodes/containers/EpisodesPanel';
import { loadEpisodesView, type EpisodesView } from '@/features/episodes/loaders/loadEpisodesView';
import { FavoritesPanel, useFavoritesStore } from '@/features/favorites';
import { resetCharacterCache } from '@/features/favorites/store/favoriteCharacterCache';
import { TourGuide, useOnboardingStore } from '@/features/onboarding';
import { parseSelection } from '@/features/selection';
import type { CharacterRepository } from '@/services';
import { SectionJumpButton } from '@/shared/components';
import { JUMP_SECTIONS, SECTION_IDS } from '@/shared/constants/sections';
import { createFakeRepository } from './fakeRepository';
import { currentSearch, push, resetNavigationMock, setSearchParams } from './mockNavigation';
import { NavigationGate } from './navigationGate';

/**
 * Feature-spec harness: the home page as the user gets it, minus the async Server Component.
 *
 * `page.tsx` cannot be rendered by React Testing Library, so this does what it does: parse the
 * URL, run the REAL loaders (over the fake repository) and hand their results to the real client
 * containers, in the same layout (favorites deck, Character #1, Character #2, episodes keyed by
 * the pair, the section anchors, the tour guide). `serverRender()` re-runs the loaders for the current URL, which
 * is what Next does once a navigation lands.
 *
 * Specs must mock `next/navigation` themselves (`vi.mock` is hoisted per test file):
 *   vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
 */

interface HomeData {
  c1: number | null;
  c2: number | null;
  first: CharacterPageResult;
  second: CharacterPageResult;
  episodes: EpisodesView;
}

interface HomeProps {
  data: HomeData;
  repository: CharacterRepository;
  jump: boolean;
}

async function loadHome(repository: CharacterRepository, search: string): Promise<HomeData> {
  const selection = parseSelection(Object.fromEntries(new URLSearchParams(search)));
  const [first, second, episodes] = await Promise.all([
    loadCharacterPage(repository, selection.p1),
    loadCharacterPage(repository, selection.p2),
    loadEpisodesView(repository, selection.c1, selection.c2),
  ]);
  return { c1: selection.c1, c2: selection.c2, first, second, episodes };
}

function Home({ data, repository, jump }: HomeProps) {
  return (
    <>
      <FavoritesPanel repository={repository} />
      <div id={SECTION_IDS.first}>
        <CharacterSection slot={1} result={data.first} />
      </div>
      <div id={SECTION_IDS.second}>
        <CharacterSection slot={2} result={data.second} />
      </div>
      <div id={SECTION_IDS.episodes}>
        {/* Keyed by the pair, like the episodes Suspense boundary in page.tsx. */}
        <EpisodesPanel key={`${data.c1}-${data.c2}`} view={data.episodes} />
      </div>
      {jump ? <SectionJumpButton sections={JUMP_SECTIONS} /> : null}
      <TourGuide />
    </>
  );
}

interface RenderHomeOptions {
  repository?: CharacterRepository;
  /** Wrap in `NavigationGate`, so `holdNavigation()` can keep navigations in flight. */
  gate?: boolean;
  /** Also render the floating section jump button (needs an IntersectionObserver double). */
  jump?: boolean;
}

/** Opens the home page at `/?<search>`. */
export async function renderHome(search = '', options: RenderHomeOptions = {}) {
  const repository = options.repository ?? createFakeRepository();
  const jump = options.jump ?? false;
  setSearchParams(search);
  const data = await loadHome(repository, search);
  const view = render(<Home data={data} repository={repository} jump={jump} />, {
    wrapper: options.gate ? NavigationGate : undefined,
  });

  /** Re-runs the loaders for the URL as it is now, like the server after a navigation. */
  async function serverRender() {
    const next = await loadHome(repository, currentSearch());
    await act(async () => {
      view.rerender(<Home data={next} repository={repository} jump={jump} />);
    });
  }

  /** The last pushed URL becomes the current one and the server renders it. */
  async function followNavigation() {
    const href = push.mock.lastCall?.[0];
    if (href === undefined) throw new Error('No navigation was pushed');
    setSearchParams(href.split('?')[1] ?? '');
    await serverRender();
  }

  return { ...view, repository, serverRender, followNavigation };
}

/**
 * Clean slate for every spec: no URL, no recorded navigation, no favorites, and the first-visit
 * tour already done (only `specs/onboarding` turns it back on, with `startTour()`).
 */
export function resetHome(): void {
  resetNavigationMock();
  resetCharacterCache();
  useFavoritesStore.setState({ characterIds: [] });
  useOnboardingStore.setState({ completed: true });
}

/** A first visit: the tour has not been completed yet. */
export function startTour(): void {
  useOnboardingStore.setState({ completed: false });
}
