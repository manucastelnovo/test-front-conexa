import type { Episode } from '@/shared/types';

export function buildEpisode(overrides: Partial<Episode> = {}): Episode {
  const id = overrides.id ?? 1;
  return {
    id,
    name: `Episode ${id}`,
    code: `S01E${String(id).padStart(2, '0')}`,
    airDate: 'December 2, 2013',
    ...overrides,
  };
}

export const pilot = buildEpisode({ id: 1, name: 'Pilot', code: 'S01E01', airDate: 'December 2, 2013' });
export const lawnmowerDog = buildEpisode({ id: 2, name: 'Lawnmower Dog', code: 'S01E02', airDate: 'December 9, 2013' });
export const anatomyPark = buildEpisode({ id: 3, name: 'Anatomy Park', code: 'S01E03', airDate: 'December 16, 2013' });
export const mNightShaymAliens = buildEpisode({ id: 4, name: 'M. Night Shaym-Aliens!', code: 'S01E04', airDate: 'January 13, 2014' });
export const somethingRicked = buildEpisode({ id: 9, name: 'Something Ricked This Way Comes', code: 'S01E09', airDate: 'March 24, 2014' });

export const allEpisodes: Episode[] = [pilot, lawnmowerDog, anatomyPark, mNightShaymAliens, somethingRicked];
