import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('shows the label and the data source in the banner', () => {
    render(<AppHeader label="Rick & Morty · Episode comparator" />);

    const banner = screen.getByRole('banner');
    expect(banner).toHaveTextContent('Rick & Morty · Episode comparator');
    expect(banner).toHaveTextContent('Data · rickandmortyapi.com');
  });

  it('renders global actions in its slot', () => {
    render(<AppHeader label="Label" actions={<button type="button">Menu</button>} />);

    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument();
  });
});
