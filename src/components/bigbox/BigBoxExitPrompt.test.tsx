import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeGamepad, press, runFrame } from '../../test/fake-gamepad';
import { BigBoxExitPrompt } from './BigBoxExitPrompt';

beforeAll(installFakeGamepad);

function ExitPromptPage({ onConfirm }: { onConfirm: (dontAskAgain: boolean) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <BigBoxExitPrompt
      isOpen={open}
      onCancel={() => setOpen(false)}
      onConfirm={(dontAskAgain) => { onConfirm(dontAskAgain); setOpen(false); }}
      onGamepadInput={vi.fn()}
    />
  );
}

describe('BigBox exit prompt', () => {
  beforeEach(() => runFrame());

  it('is a Dialog with a Close button', () => {
    render(<ExitPromptPage onConfirm={vi.fn()} />);
    const dialog = screen.getByRole('dialog', { name: 'Exit Application?' });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog.isConnected).toBe(false);
  });

  it('confirms with A on Exit, which has Focus first', () => {
    const onConfirm = vi.fn();
    render(<ExitPromptPage onConfirm={onConfirm} />);
    press('A');
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('toggles "don\'t ask again" with Up and A, then confirms from Exit', () => {
    const onConfirm = vi.fn();
    render(<ExitPromptPage onConfirm={onConfirm} />);
    press('UP');
    press('A');
    press('DOWN');
    press('A');
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('cancels with Left then A, and with B', () => {
    const onConfirm = vi.fn();
    const { unmount } = render(<ExitPromptPage onConfirm={onConfirm} />);
    press('LEFT');
    press('A');
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();

    render(<ExitPromptPage onConfirm={onConfirm} />);
    press('B');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
