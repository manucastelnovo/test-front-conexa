import { createRickAndMortyRepository } from './rickAndMortyRepository';

/** Composition root: the only place that instantiates the production repository. */
export const repository = createRickAndMortyRepository();

export type { CharacterRepository } from './characterRepository';
