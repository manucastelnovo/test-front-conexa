import type { Character } from '@/shared/types';

export function buildCharacter(overrides: Partial<Character> = {}): Character {
  const id = overrides.id ?? 1;
  return {
    id,
    name: `Character ${id}`,
    status: 'Alive',
    species: 'Human',
    image: `https://rickandmortyapi.com/api/character/avatar/${id}.jpeg`,
    episodeIds: [],
    ...overrides,
  };
}

// Intentional overlaps:
// rick + morty      → onlyA [1], shared [2, 3], onlyB [4]
// rick + birdperson → shared [] (empty state for the shared section)
export const rick = buildCharacter({
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  episodeIds: [1, 2, 3],
});

export const morty = buildCharacter({
  id: 2,
  name: 'Morty Smith',
  status: 'Alive',
  species: 'Human',
  episodeIds: [2, 3, 4],
});

export const summer = buildCharacter({
  id: 3,
  name: 'Summer Smith',
  status: 'Alive',
  species: 'Human',
  episodeIds: [3, 4],
});

export const birdperson = buildCharacter({
  id: 47,
  name: 'Birdperson',
  status: 'Dead',
  species: 'Alien',
  episodeIds: [9],
});

export const mrPoopybutthole = buildCharacter({
  id: 244,
  name: 'Mr. Poopybutthole',
  status: 'unknown',
  species: 'Poopybutthole',
  episodeIds: [4],
});

const namedCharacters: Character[] = [rick, morty, summer, birdperson, mrPoopybutthole];

/**
 * The fake catalog the fake repository pages through: the named characters first, then plain
 * fillers (ids 101+), 25 in total so there are two full pages of 10 and a partial last one.
 */
export const allCharacters: Character[] = [
  ...namedCharacters,
  ...Array.from({ length: 20 }, (_, index) => buildCharacter({ id: 101 + index })),
];
