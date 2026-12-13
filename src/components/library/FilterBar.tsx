"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { GameFilters } from '../../lib/tauri-bridge';
import { useTranslation } from '../../i18n';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';
import { OptionGrid } from '../ui/OptionGrid';
import { Tooltip } from '../ui/Tooltip';

interface FilterBarProps {
  filters: GameFilters;
  genres: string[];
  subGenres: string[];
  onFiltersChange: Dispatch<SetStateAction<GameFilters>>;
  onSearchChange: (value: string) => void;
  /** Games matching every Filter. */
  resultCount?: number;
  /** Games in the Library after the content filter. */
  librarySize?: number;
}

type Popover = 'genre' | 'subGenre';

/**
 * The Library's filter bar: Genre and Sub-genre Filter buttons that carry their
 * value and open a grid popover, a Filter tag for search text, the Result count
 * and Clear. It wraps onto a second line only when the window is narrow.
 */
export function FilterBar({
  filters,
  genres,
  subGenres,
  onFiltersChange,
  onSearchChange,
  resultCount,
  librarySize,
}: FilterBarProps) {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState<{ popover: Popover; anchor: HTMLElement } | null>(null);
  const genreButton = useRef<HTMLButtonElement>(null);
  const subGenreButton = useRef<HTMLButtonElement>(null);
  const formatNumber = (value?: number) => (value === undefined ? '…' : new Intl.NumberFormat(language).format(value));

  const search = filters.searchQuery?.trim() ?? '';
  const isFiltered = Boolean(filters.genre || filters.subGenre || search);
  const genreLabel = t('library.genre');
  const subGenreLabel = t('library.subGenre');

  const setGenre = (genre: string | undefined) => {
    onFiltersChange((previous) => ({ ...previous, genre, subGenre: undefined }));
  };
  const setSubGenre = (subGenre: string | undefined) => {
    onFiltersChange((previous) => ({ ...previous, subGenre }));
  };
  const clearSearch = () => {
    onSearchChange('');
    onFiltersChange((previous) => ({ ...previous, searchQuery: undefined }));
  };
  const clearAll = () => {
    onSearchChange('');
    onFiltersChange((previous) => ({
      ...previous,
      genre: undefined,
      subGenre: undefined,
      searchQuery: undefined,
    }));
    genreButton.current?.focus();
  };

  return (
    <div
      role="group"
      aria-label={t('library.filters')}
      data-testid="filter-bar"
      className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2"
    >
      <FilterButton
        buttonRef={genreButton}
        label={genreLabel}
        value={filters.genre}
        onOpen={(anchor) => setOpen({ popover: 'genre', anchor })}
        onClear={() => {
          setGenre(undefined);
          genreButton.current?.focus();
        }}
        clearLabel={t('library.removeFilter', { filter: genreLabel })}
      />
      <FilterButton
        buttonRef={subGenreButton}
        label={subGenreLabel}
        value={filters.subGenre}
        disabledReason={!filters.genre ? t('library.pickGenreFirst') : undefined}
        onOpen={(anchor) => setOpen({ popover: 'subGenre', anchor })}
        onClear={() => {
          setSubGenre(undefined);
          subGenreButton.current?.focus();
        }}
        clearLabel={t('library.removeFilter', { filter: subGenreLabel })}
      />

      {search ? (
        <Button
          size="sm"
          aria-label={t('library.removeSearchFilter', { query: search })}
          onClick={clearSearch}
          className="border-[var(--theme-primary)]"
          data-testid="search-filter-tag"
        >
          <span className="max-w-48 truncate">“{search}”</span>
          <Icon icon={X} size="sm" />
        </Button>
      ) : null}

      <span aria-live="polite" data-testid="result-count" className="whitespace-nowrap text-sm font-bold text-[var(--theme-text)]">
        {isFiltered
          ? t('library.resultCount', { count: formatNumber(resultCount), total: formatNumber(librarySize) })
          : t('library.librarySize', { total: formatNumber(librarySize) })}
      </span>

      {isFiltered ? (
        <Button size="sm" variant="secondary" onClick={clearAll}>
          {t('library.clearFilters')}
        </Button>
      ) : null}

      {open?.popover === 'genre' ? (
        <FilterPopover
          anchor={open.anchor}
          title={genreLabel}
          allLabel={t('library.allGenres')}
          options={genres}
          selected={filters.genre}
          onClose={() => setOpen(null)}
          onPick={(genre) => {
            setOpen(null);
            setGenre(genre);
          }}
        />
      ) : null}
      {open?.popover === 'subGenre' && filters.genre ? (
        <FilterPopover
          anchor={open.anchor}
          title={t('library.subGenresOf', { genre: filters.genre })}
          allLabel={t('library.allOf', { genre: filters.genre })}
          options={subGenres}
          selected={filters.subGenre}
          onClose={() => setOpen(null)}
          onPick={(subGenre) => {
            setOpen(null);
            setSubGenre(subGenre);
          }}
        />
      ) : null}
    </div>
  );
}

interface FilterButtonProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  label: string;
  value?: string;
  /** Set to disable the button (it stays focusable); shown as its tooltip. */
  disabledReason?: string;
  onOpen: (button: HTMLButtonElement) => void;
  onClear: () => void;
  clearLabel: string;
}

function FilterButton({ buttonRef, label, value, disabledReason, onOpen, onClear, clearLabel }: FilterButtonProps) {
  const tooltip = disabledReason ?? (value ? `${label}: ${value}` : '');
  return (
    <span className="inline-flex items-center gap-1">
      <Tooltip content={tooltip}>
        <Button
          ref={buttonRef}
          // aria-disabled, not disabled: the button stays focusable so keyboard
          // and controller users reach the tooltip that says why.
          aria-disabled={disabledReason ? true : undefined}
          aria-haspopup="dialog"
          onClick={(event) => {
            if (!disabledReason) onOpen(event.currentTarget);
          }}
          // Disabled stays readable: a dashed border and muted text instead of the usual fade.
          className={`${value ? 'border-[var(--theme-primary)]' : ''} aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-[var(--theme-text-muted)] aria-disabled:hover:bg-[var(--theme-surface)]`}
        >
          {value ? (
            <>
              <span>{label}:</span>
              <span className="max-w-48 truncate font-black">{value}</span>
            </>
          ) : (
            <span>{label}</span>
          )}
          <Icon icon={ChevronDown} size="sm" />
        </Button>
      </Tooltip>
      {value ? (
        <Tooltip content={clearLabel}>
          <Button variant="icon" size="sm" aria-label={clearLabel} onClick={onClear}>
            <Icon icon={X} size="sm" />
          </Button>
        </Tooltip>
      ) : null}
    </span>
  );
}

interface FilterPopoverProps {
  anchor: HTMLElement | null;
  title: string;
  /** The first option, which removes the Filter. */
  allLabel: string;
  options: string[];
  selected?: string;
  onClose: () => void;
  onPick: (value: string | undefined) => void;
}

/** A grid of every option, starting with "All …", in a popover under its Filter button. */
function FilterPopover({ anchor, title, onClose, allLabel, options, selected, onPick }: FilterPopoverProps) {
  return (
    <Dialog title={title} onClose={onClose} anchor={anchor} className="w-[min(60rem,calc(100vw-16px))]">
      <OptionGrid<string | undefined>
        options={[{ label: allLabel, value: undefined }, ...options.map((option) => ({ label: option, value: option }))]}
        selected={selected}
        onPick={onPick}
        className="grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      />
    </Dialog>
  );
}
