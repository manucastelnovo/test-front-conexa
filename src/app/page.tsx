import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CharacterColumn, CharacterSectionSkeleton } from '@/features/characters';
import { EpisodesColumn, EpisodesSectionSkeleton, getMatchupMetadata } from '@/features/episodes';
import { FavoritesPanel } from '@/features/favorites';
import { TourGuide } from '@/features/onboarding';
import { FlightDivider, PageIntro, SectionJumpButton } from '@/shared/components';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/shared/constants/brand';
import { JUMP_SECTIONS, SECTION_IDS } from '@/shared/constants/sections';
import { parseSelection, type SearchParamsRecord } from '@/features/selection';
import styles from './page.module.css';

interface HomeProps {
  searchParams: Promise<SearchParamsRecord>;
}

/**
 * A shared link names the pair and gets its own preview image. Only the two characters are
 * read (the same cached request the episodes section makes); without a pair, layout defaults.
 */
export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  const { c1, c2 } = parseSelection(await searchParams);
  return getMatchupMetadata(c1, c2);
}

/**
 * SSR: the URL (`c1`, `c2`, `p1`, `p2`) decides what every section renders. A bare `/` starts
 * with nothing selected; the first-visit tour (`TourGuide`) guides the two picks.
 */
export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const selection = parseSelection(params);

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <PageIntro title={PRODUCT_NAME} description={PRODUCT_TAGLINE} />
        {/* Reads the URL (useSearchParams) and localStorage: client-only, behind a boundary. */}
        <Suspense fallback={null}>
          <FavoritesPanel />
        </Suspense>
        <FlightDivider />
      </div>

      {/* Stable wrappers (outside the boundaries) are the anchors the jump shortcut uses. */}
      <div className={styles.characters}>
        <div id={SECTION_IDS.first} className={styles.anchor}>
          <Suspense fallback={<CharacterSectionSkeleton slot={1} />}>
            <CharacterColumn slot={1} page={selection.p1} />
          </Suspense>
        </div>
        <div id={SECTION_IDS.second} className={styles.anchor}>
          <Suspense fallback={<CharacterSectionSkeleton slot={2} />}>
            <CharacterColumn slot={2} page={selection.p2} />
          </Suspense>
        </div>
      </div>

      {/*
        Keyed by the pair: a new pair is a new boundary, so its skeleton shows right away.
        Without the key, the selection transition would hold the whole page (and keep the
        clicked column dimmed) until the uncached episode comparison finished loading.
        The wrapper around it is stable: the jump shortcut observes and scrolls to it.
      */}
      <div id={SECTION_IDS.episodes} className={styles.anchor}>
        <Suspense key={`${selection.c1}-${selection.c2}`} fallback={<EpisodesSectionSkeleton />}>
          <EpisodesColumn c1={selection.c1} c2={selection.c2} />
        </Suspense>
      </div>

      {/* Rendered once, outside the keyed boundary, so a new pair never remounts it. */}
      <SectionJumpButton sections={JUMP_SECTIONS} />
      {/* First-visit tour: renders nothing, scrolls after each pick. Reads the URL: client-only. */}
      <Suspense fallback={null}>
        <TourGuide />
      </Suspense>
    </div>
  );
}
