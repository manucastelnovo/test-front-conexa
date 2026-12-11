import type { Character, CharacterStatus } from '@/shared/types';
import type { CharacterDto } from './dtos';

const STATUSES: readonly CharacterStatus[] = ['Alive', 'Dead', 'unknown'];
const TRAILING_ID = /\/(\d+)\/?$/;

function toStatus(raw: string): CharacterStatus {
  return STATUSES.find((status) => status === raw) ?? 'unknown';
}

function toEpisodeIds(urls: string[]): number[] {
  return urls.flatMap((url) => {
    const match = TRAILING_ID.exec(url);
    return match ? [Number(match[1])] : [];
  });
}

export function toCharacter(dto: CharacterDto): Character {
  return {
    id: dto.id,
    name: dto.name,
    status: toStatus(dto.status),
    species: dto.species,
    image: dto.image,
    episodeIds: toEpisodeIds(dto.episode),
  };
}
