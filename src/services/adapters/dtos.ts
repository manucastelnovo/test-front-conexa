/**
 * Raw Rick & Morty REST API shapes. They must never leave `services/`:
 * adapters map them to the domain types in `shared/types`.
 */

interface LocationRefDto {
  name: string;
  url: string;
}

export interface CharacterDto {
  id: number;
  name: string;
  status: string;
  species: string;
  type: string;
  gender: string;
  origin: LocationRefDto;
  location: LocationRefDto;
  image: string;
  episode: string[];
  url: string;
  created: string;
}

export interface EpisodeDto {
  id: number;
  name: string;
  air_date: string;
  episode: string;
  characters: string[];
  url: string;
  created: string;
}

export interface PageInfoDto {
  count: number;
  pages: number;
  next: string | null;
  prev: string | null;
}

export interface PageDto<T> {
  info: PageInfoDto;
  results: T[];
}
