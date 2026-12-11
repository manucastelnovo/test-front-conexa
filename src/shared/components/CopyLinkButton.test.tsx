import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyLinkButton } from './CopyLinkButton';

/** userEvent installs its own clipboard double on setup: spy on it afterwards. */
function setup(resetAfterMs?: number) {
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  render(<CopyLinkButton resetAfterMs={resetAfterMs} />);
  return { user, writeText };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CopyLinkButton', () => {
  it('copies the current URL and announces it', async () => {
    const { user, writeText } = setup();
    writeText.mockResolvedValue();

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Link copied to the clipboard');
  });

  it('says so when the clipboard rejects the copy', async () => {
    const { user, writeText } = setup();
    writeText.mockRejectedValue(new Error('denied'));

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(screen.getByRole('button', { name: 'Copy failed' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Copy it from the address bar');
  });

  it('fails gracefully when there is no clipboard (insecure context)', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined });
    render(<CopyLinkButton />);

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(screen.getByRole('button', { name: 'Copy failed' })).toBeInTheDocument();
  });

  it('goes back to "Copy link" after the feedback', async () => {
    const { user, writeText } = setup(10);
    writeText.mockResolvedValue();

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(await screen.findByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
