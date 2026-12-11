export interface Episode {
  id: number;
  name: string;
  /** Season/episode code, e.g. `S01E01`. */
  code: string;
  /** Air date as published by the API, e.g. `December 2, 2013`. */
  airDate: string;
}
