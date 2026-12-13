import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push } from '@/test-utils/mockNavigation';
import { toCharacter } from '@/services/adapters/toCharacter';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { buildCharacterDto } from '@/services/fixtures/dtos';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const firstColumn = () => within(screen.getByRole('region', { name: 'Character #1' }));

beforeEach(() => resetHome());

describe('Character card: status and species', () => {
  it('shows the name with its status and species, whatever the status', async () => {
    await renderHome();

    expect(firstColumn().getByRole('button', { name: 'Rick Sanchez' })).toHaveAccessibleDescription('Alive - Human');
    expect(firstColumn().getByRole('button', { name: 'Birdperson' })).toHaveAccessibleDescription('Dead - Alien');
    expect(firstColumn().getByRole('button', { name: 'Mr. Poopybutthole' })).toHaveAccessibleDescription(
      'Unknown - Poopybutthole',
    );
    // The name is already the button's label: the avatar is not announced a second time.
    expect(firstColumn().queryByRole('img', { name: 'Rick Sanchez' })).not.toBeInTheDocument();
  });

  it('shows a status the API does not document as unknown', async () => {
    const zombie = toCharacter(buildCharacterDto({ id: 900, name: 'Zombie Rick', status: 'Zombie' }));
    const repository = createFakeRepository({
      getCharacters: async (page) => ({ items: [zombie], page, totalPages: 1 }),
    });

    await renderHome('', { repository });

    expect(firstColumn().getByRole('button', { name: 'Zombie Rick' })).toHaveAccessibleDescription('Unknown - Human');
  });

  it('can be picked with the keyboard', async () => {
    await renderHome();

    const card = firstColumn().getByRole('button', { name: 'Morty Smith' });
    act(() => card.focus());
    await userEvent.keyboard('{Enter}');

    expect(push).toHaveBeenCalledWith('/?c1=2', { scroll: false });
  });
});
