import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppSidebar } from './AppSidebar';

describe('AppSidebar', () => {
  it('shows the product name and toggles the favorites drawer', async () => {
    render(
      <AppSidebar productName="Multiverse Match">
        <p>Drawer content</p>
      </AppSidebar>,
    );

    expect(screen.getByText('Multiverse Match')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Favorites' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toHaveTextContent(
      'Drawer content',
    );
  });
});
