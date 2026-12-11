import { Suspense } from 'react';
import { CharacterColumn, CharacterSectionSkeleton } from '@/features/characters';
import { EpisodesColumn, EpisodesSectionSkeleton } from '@/features/episodes';
import { FavoritesPanel } from '@/features/favorites';
import { parseSelection, SwapSelectionButton, type SearchParamsRecord } from '@/features/selection';
import styles from './page.module.css';

interface HomeProps {
  searchParams: Promise<SearchParamsRecord>;
}

/** SSR: the URL (`c1`, `c2`, `p1`, `p2`) decides what every section renders. */
export default async function Home({ searchParams }: HomeProps) {
  const selection = parseSelection(await searchParams);

  return (
    <div className={styles.page}>
      {/* Compact toolbar: context and shortcuts, kept low so the character cards lead. */}
      <div className={styles.toolbar}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Compare episodes</h1>
          <p className={styles.description}>
            Pick one character per column to see who appears where.
          </p>
        </div>
        {/* Reads the URL (useSearchParams) and localStorage: client-only, behind a boundary. */}
        <Suspense fallback={null}>
          <FavoritesPanel />
        </Suspense>
      </div>

      <div className={styles.characters}>
        <Suspense fallback={<CharacterSectionSkeleton slot={1} />}>
          <CharacterColumn slot={1} page={selection.p1} />
        </Suspense>
        <div className={styles.swap}>
          <SwapSelectionButton />
        </div>
        <Suspense fallback={<CharacterSectionSkeleton slot={2} />}>
          <CharacterColumn slot={2} page={selection.p2} />
        </Suspense>
      </div>

      <Suspense fallback={<EpisodesSectionSkeleton />}>
        <EpisodesColumn c1={selection.c1} c2={selection.c2} />
      </Suspense>
    </div>
  );
}
