import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { GameFilters } from '../../lib/tauri-bridge';
import { installFakeGamepad, press, runFrame } from '../../test/fake-gamepad';
import { FilterBar } from './FilterBar';

beforeAll(installFakeGamepad);

const GENRES = ['Adventure', 'Arcade', 'Sports'];
const ARCADE = ['Amidar', 'Avoid it', 'Pac Man'];

function Bar({ initial = {} }: { initial?: GameFilters }) {
  const [filters, setFilters] = useState<GameFilters>(initial);
  return (
    <>
      <FilterBar
        filters={filters}
        genres={GENRES}
        subGenres={filters.genre === 'Arcade' ? ARCADE : []}
        onFiltersChange={setFilters}
        onSearchChange={() => {}}
        resultCount={3}
        librarySize={30000}
      />
      <output aria-label="filters">{JSON.stringify({ genre: filters.genre, subGenre: filters.subGenre })}</output>
    </>
  );
}

const genreButton = () => screen.getByRole('button', { name: /^Genre/ });
const filtersShown = () => JSON.parse(screen.getByLabelText('filters').textContent ?? '{}');

describe('filter bar with a controller', () => {
  beforeEach(() => runFrame());

  it('B closes a Filter popover and returns Focus to its button', () => {
    render(<Bar />);
    genreButton().focus();
    fireEvent.click(genreButton());
    expect(screen.getByRole('dialog', { name: 'Genre' })).toBeTruthy();

    press('B');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(genreButton());
  });

  it('the D-pad moves through the grid, starting at "All …", and A picks the option', () => {
    render(<Bar />);
    fireEvent.click(genreButton());
    expect(document.activeElement?.textContent).toBe('All genres');

    press('RIGHT');
    press('RIGHT');
    press('A');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(filtersShown()).toEqual({ genre: 'Arcade' });
  });

  it('A on "All …" removes the Filter from inside the popover', () => {
    render(<Bar initial={{ genre: 'Arcade', subGenre: 'Pac Man' }} />);
    fireEvent.click(screen.getByRole('button', { name: /^Sub-Genre/ }));
    expect(document.activeElement?.textContent).toBe('Pac Man');

    press('LEFT');
    press('LEFT');
    press('LEFT');
    press('A');

    expect(filtersShown()).toEqual({ genre: 'Arcade' });
  });

  it('keeps the disabled Sub-genre button focusable, so keyboard and controller users reach its explanation', () => {
    render(<Bar />);
    const subGenre = screen.getByRole('button', { name: /^Sub-Genre/ });
    expect(subGenre.getAttribute('aria-disabled')).toBe('true');
    expect(subGenre.hasAttribute('disabled')).toBe(false);

    subGenre.focus();
    expect(document.activeElement).toBe(subGenre);
    fireEvent.focus(subGenre);
    expect(screen.getByRole('tooltip').textContent).toBe('Pick a genre first');

    fireEvent.click(subGenre);
    fireEvent.keyDown(subGenre, { key: 'Enter' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows "N of M games" with a Filter set and "M games" without', () => {
    const { unmount } = render(<Bar initial={{ genre: 'Arcade' }} />);
    expect(screen.getByTestId('result-count').textContent).toBe('3 of 30,000 games');
    unmount();
    render(<Bar />);
    expect(screen.getByTestId('result-count').textContent).toBe('30,000 games');
  });
});
