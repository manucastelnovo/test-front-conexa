import { Star } from 'lucide-react';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  characterName: string;
  isFavorite: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function FavoriteButton({
  characterName,
  isFavorite,
  onToggle,
  disabled = false,
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      className={styles.root}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite ? `Remove ${characterName} from favorites` : `Add ${characterName} to favorites`
      }
      onClick={onToggle}
      disabled={disabled}
    >
      <Star size={16} strokeWidth={1.5} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  );
}
