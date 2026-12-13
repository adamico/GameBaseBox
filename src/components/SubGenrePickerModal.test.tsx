import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SubGenrePickerModal } from './SubGenrePickerModal';

const SUB_GENRES = ['Platformer', 'Puzzle', 'Run and Gun', 'Shoot-em-up', 'Maze'];

function PickerPage({ onSelect = vi.fn() }: { onSelect?: (subGenre: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>More</button>
      <SubGenrePickerModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onSelect={(subGenre) => { onSelect(subGenre); setOpen(false); }}
        subGenres={SUB_GENRES}
        title="Arcade Sub-Genres"
      />
    </>
  );
}

function openPicker() {
  const opener = screen.getByRole('button', { name: 'More' });
  opener.focus();
  fireEvent.click(opener);
  return { opener, dialog: screen.getByRole('dialog', { name: 'Arcade Sub-Genres' }) };
}

describe('sub-genre picker dialog', () => {
  const closeWith: Record<string, (dialog: HTMLElement) => void> = {
    Esc: (dialog) => fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' }),
    'a click outside': (dialog) => fireEvent.mouseDown(dialog.parentElement!),
    Close: () => fireEvent.click(screen.getByRole('button', { name: 'Close' })),
  };

  for (const [how, close] of Object.entries(closeWith)) {
    it(`closes on ${how} and returns Focus to the control that opened it`, () => {
      render(<PickerPage />);
      const { opener, dialog } = openPicker();
      expect(dialog.contains(document.activeElement)).toBe(true);
      act(() => close(dialog));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(opener);
    });
  }

  it('moves through the grid with the arrow keys and picks with Enter', () => {
    const onSelect = vi.fn();
    render(<PickerPage onSelect={onSelect} />);
    openPicker();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Maze');
  });

  it('does not move the highlight when the pointer hovers an option (ADR 0001)', () => {
    const onSelect = vi.fn();
    render(<PickerPage onSelect={onSelect} />);
    openPicker();
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Maze' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Platformer');
  });
});
