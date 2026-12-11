import type { Episode } from '@/shared/types';
import type { EpisodeDto } from './dtos';

export function toEpisode(dto: EpisodeDto): Episode {
  return {
    id: dto.id,
    name: dto.name,
    code: dto.episode,
    airDate: dto.air_date,
  };
}
