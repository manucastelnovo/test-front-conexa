import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { CharacterColumn, CharacterSectionSkeleton } from '@/features/characters';
import { EpisodesColumn, EpisodesSectionSkeleton } from '@/features/episodes';
import { FavoritesPanel } from '@/features/favorites';
import { FlightDivider, PageIntro } from '@/shared/components';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/shared/constants/brand';
import {
  defaultSelectionHref,
  parseSelection,
  type SearchParamsRecord,
} from '@/features/selection';
import styles from './page.module.css';

interface HomeProps {
  searchParams: Promise<SearchParamsRecord>;
}

/** SSR: the URL (`c1`, `c2`, `p1`, `p2`) decides what every section renders. */
export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  // A bare entry starts with Rick Sanchez as Character #1, written to the URL so it stays the single source of truth.
  const entry = defaultSelectionHref(params);
  if (entry) redirect(entry);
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

      <div className={styles.characters}>
        <Suspense fallback={<CharacterSectionSkeleton slot={1} />}>
          <CharacterColumn slot={1} page={selection.p1} />
        </Suspense>
        <Suspense fallback={<CharacterSectionSkeleton slot={2} />}>
          <CharacterColumn slot={2} page={selection.p2} />
        </Suspense>
      </div>

      {/*
        Keyed by the pair: a new pair is a new boundary, so its skeleton shows right away.
        Without the key, the selection transition would hold the whole page (and keep the
        clicked column dimmed) until the uncached episode comparison finished loading.
      */}
      <Suspense key={`${selection.c1}-${selection.c2}`} fallback={<EpisodesSectionSkeleton />}>
        <EpisodesColumn c1={selection.c1} c2={selection.c2} />
      </Suspense>
    </div>
  );
}
