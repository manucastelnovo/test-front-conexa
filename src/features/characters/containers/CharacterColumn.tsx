import { repository } from '@/services/repository';
import type { Slot } from '@/features/selection';
import { loadCharacterPage } from '../loaders/loadCharacterPage';
import { CharacterSection } from './CharacterSection';

interface CharacterColumnProps {
  slot: Slot;
  page: number;
}

/** Server container: loads one page of characters and hands it to the client section. */
export async function CharacterColumn({ slot, page }: CharacterColumnProps) {
  const result = await loadCharacterPage(repository, page);
  return <CharacterSection slot={slot} result={result} />;
}
