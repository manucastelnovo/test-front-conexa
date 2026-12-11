import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('shows the product name in the banner', () => {
    render(<AppHeader productName="Multiverse Match" />);

    expect(screen.getByRole('banner')).toHaveTextContent('Multiverse Match');
  });

  it('renders global actions in its slot', () => {
    render(
      <AppHeader productName="Multiverse Match" actions={<button type="button">Menu</button>} />,
    );

    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument();
  });
});
