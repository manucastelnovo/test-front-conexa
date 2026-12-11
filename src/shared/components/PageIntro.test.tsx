import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageIntro } from './PageIntro';

describe('PageIntro', () => {
  it('renders the title as the page heading with its description', () => {
    render(<PageIntro title="Multiverse Match" description="Pick one character per column." />);

    expect(screen.getByRole('heading', { level: 1, name: 'Multiverse Match' })).toBeInTheDocument();
    expect(screen.getByText('Pick one character per column.')).toBeInTheDocument();
  });
});
