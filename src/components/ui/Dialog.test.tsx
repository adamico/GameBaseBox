import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockGames } from '../../data/mockGames';
import type { GameFilters } from '../../lib/tauri-bridge';
import { useUnifiedLibraryNavigation, type UseUnifiedLibraryNavigationProps } from '../../hooks/useUnifiedLibraryNavigation';
import { installFakeGamepad, press, runFrame } from '../../test/fake-gamepad';
import { Dialog } from './Dialog';

vi.mock('../../lib/tauri-bridge', () => ({
  exitApp: vi.fn(),
  getWindowSize: vi.fn(),
  isWindowFullscreen: vi.fn().mockResolvedValue(false),
}));

beforeAll(installFakeGamepad);

function Library({ dialogOpen, onSelectGame }: { dialogOpen: boolean; onSelectGame: () => void }) {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [filters, setFilters] = useState<GameFilters>({});
  const [isOpen, setIsOpen] = useState(dialogOpen);
  const props = {
    isFullscreen: false, viewMode: 'list', setViewMode: vi.fn(), games: mockGames,
    selectedGame: null, handleGameSelect: onSelectGame, filters, setFilters,
    setSearchInput: vi.fn(), focusedIndex, setFocusedIndex,
    toggleFocusedFavorite: vi.fn(() => true), updateSettings: vi.fn(), onGamepadInput: vi.fn(),
    activeHeaderItemIndex: 0, setActiveHeaderItemIndex: vi.fn(), activeHeaderRow: 0,
    setActiveHeaderRow: vi.fn(), activeRailIndex: 0, setActiveRailIndex: vi.fn(),
    railFocusIndices: {}, setRailFocusIndices: vi.fn(), rails: [], genres: [],
    visibleSubGenres: [], hasOverflowSubGenres: false, gridColumns: 6,
    persistWindowSize: vi.fn(), recentlyPlayedIds: [],
  } as UseUnifiedLibraryNavigationProps;
  useUnifiedLibraryNavigation(props);
  return (
    <>
      <output aria-label="Library focus">{focusedIndex}</output>
      {isOpen && (
        <Dialog title="Pick a sub-genre" onClose={() => setIsOpen(false)}>
          <button type="button">Platformer</button>
        </Dialog>
      )}
    </>
  );
}

describe('Dialog controller gate', () => {
  beforeEach(() => runFrame());

  it('moves the Library Focus with the controller when no Dialog is open', () => {
    render(<Library dialogOpen={false} onSelectGame={vi.fn()} />);
    press('DOWN');
    expect(screen.getByLabelText('Library focus').textContent).toBe('1');
  });

  it('keeps D-pad and A away from the Library while a Dialog is open, and B closes the Dialog', () => {
    const onSelectGame = vi.fn();
    render(<Library dialogOpen onSelectGame={onSelectGame} />);
    expect(screen.getByRole('dialog', { name: 'Pick a sub-genre' })).toBeTruthy();

    press('DOWN');
    press('RIGHT');
    press('A');
    expect(screen.getByLabelText('Library focus').textContent).toBe('0');
    expect(onSelectGame).not.toHaveBeenCalled();

    press('B');
    expect(screen.queryByRole('dialog')).toBeNull();

    press('DOWN');
    expect(screen.getByLabelText('Library focus').textContent).toBe('1');
  });
});
