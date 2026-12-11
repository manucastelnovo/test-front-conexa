import type { CharacterDto, EpisodeDto, PageDto } from '@/services/adapters/dtos';

const API = 'https://rickandmortyapi.com/api';

export function buildCharacterDto(overrides: Partial<CharacterDto> = {}): CharacterDto {
  return {
    id: 1,
    name: 'Rick Sanchez',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'Earth (C-137)', url: `${API}/location/1` },
    location: { name: 'Citadel of Ricks', url: `${API}/location/3` },
    image: `${API}/character/avatar/1.jpeg`,
    episode: [`${API}/episode/1`, `${API}/episode/2`, `${API}/episode/28`],
    url: `${API}/character/1`,
    created: '2017-11-04T18:48:46.250Z',
    ...overrides,
  };
}

export function buildEpisodeDto(overrides: Partial<EpisodeDto> = {}): EpisodeDto {
  return {
    id: 1,
    name: 'Pilot',
    air_date: 'December 2, 2013',
    episode: 'S01E01',
    characters: [`${API}/character/1`, `${API}/character/2`],
    url: `${API}/episode/1`,
    created: '2017-11-10T12:56:33.798Z',
    ...overrides,
  };
}

export function buildPageDto<T>(results: T[], pages = 42, count = 826): PageDto<T> {
  return {
    info: { count, pages, next: `${API}/character?page=2`, prev: null },
    results,
  };
}

export const rickDto = buildCharacterDto();

export const mortyDto = buildCharacterDto({
  id: 2,
  name: 'Morty Smith',
  image: `${API}/character/avatar/2.jpeg`,
  episode: [`${API}/episode/1`, `${API}/episode/2`],
  url: `${API}/character/2`,
});

export const pilotDto = buildEpisodeDto();

export const lawnmowerDogDto = buildEpisodeDto({
  id: 2,
  name: 'Lawnmower Dog',
  air_date: 'December 9, 2013',
  episode: 'S01E02',
  url: `${API}/episode/2`,
});
