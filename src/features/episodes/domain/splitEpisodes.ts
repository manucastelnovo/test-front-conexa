export interface EpisodeSplit {
  onlyA: number[];
  shared: number[];
  onlyB: number[];
}

const byId = (a: number, b: number) => a - b;

/**
 * Core rule of the challenge: given the episode ids of character A and B,
 * returns the episodes only A appears in, the ones both share, and the ones
 * only B appears in. Input is deduplicated and every list is sorted by id.
 */
export function splitEpisodes(episodesA: number[], episodesB: number[]): EpisodeSplit {
  const setA = new Set(episodesA);
  const setB = new Set(episodesB);

  const onlyA: number[] = [];
  const shared: number[] = [];
  for (const id of setA) {
    (setB.has(id) ? shared : onlyA).push(id);
  }
  const onlyB = [...setB].filter((id) => !setA.has(id));

  return {
    onlyA: onlyA.sort(byId),
    shared: shared.sort(byId),
    onlyB: onlyB.sort(byId),
  };
}
