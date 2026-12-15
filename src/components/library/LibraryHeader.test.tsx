import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LibraryHeader } from './LibraryHeader';
import { SettingsProvider } from '../../contexts/SettingsContext';
import { ThemeProvider, useTheme } from '../../contexts/ThemeContext';

describe('LibraryHeader', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it('shows the C64 search cursor as soon as the Theme switches to C64 Edition, without a reload', () => {
    function ThemeSwitch() {
      const { setTheme } = useTheme();
      return <button onClick={() => setTheme('c64-edition', false)}>Use C64 Edition</button>;
    }

    render(
      <SettingsProvider>
        <ThemeProvider>
          <ThemeSwitch />
          <LibraryHeader activePlatformId="c64" filters={{}} genres={[]} onExit={vi.fn()} onFiltersChange={vi.fn()} onOpenSettings={vi.fn()} onPlatformSelect={vi.fn()} onSearchChange={vi.fn()} onViewModeChange={vi.fn()} searchInput="" subGenres={[]} viewMode="grid" />
        </ThemeProvider>
      </SettingsProvider>,
    );

    expect(screen.queryByTestId('c64-search-cursor')).toBeNull();
    fireEvent.click(screen.getByText('Use C64 Edition'));
    expect(screen.getByTestId('c64-search-cursor')).toBeTruthy();
  });

  it('renders the random game button and calls onSelectRandomGame on click', () => {
    const onSelectRandomGame = vi.fn();
    render(
      <LibraryHeader
        activePlatformId="c64"
        filters={{}}
        genres={[]}
        onExit={vi.fn()}
        onFiltersChange={vi.fn()}
        onOpenSettings={vi.fn()}
        onPlatformSelect={vi.fn()}
        onSearchChange={vi.fn()}
        onViewModeChange={vi.fn()}
        searchInput=""
        subGenres={[]}
        viewMode="grid"
        onSelectRandomGame={onSelectRandomGame}
      />,
    );

    const randomBtn = screen.getByTestId('random-game-button');
    expect(randomBtn).toBeTruthy();
    randomBtn.click();
    expect(onSelectRandomGame).toHaveBeenCalledOnce();
  });
});
