"use client";

import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import type { GameFilters } from '../../lib/tauri-bridge';
import { useGamepad } from '../../hooks/useGamepad';
import { useTranslation } from '../../i18n';
import { Button, FOCUS_RING } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';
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
  const isFiltered = Boolean(filters.genre || filters.subGenre || search || filters.letter);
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
      letter: undefined,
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
  /** Set to disable the button; shown as its tooltip. */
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
          disabled={Boolean(disabledReason)}
          aria-haspopup="dialog"
          onClick={(event) => onOpen(event.currentTarget)}
          // Disabled stays readable: a dashed border and muted text instead of the usual fade.
          className={`${value ? 'border-[var(--theme-primary)]' : ''} disabled:border-dashed disabled:text-[var(--theme-text-muted)] disabled:opacity-100`}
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

type Move = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

const KEY_MOVES: Record<string, Move> = {
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
};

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
function FilterPopover({ anchor, title, onClose, ...grid }: FilterPopoverProps) {
  return (
    <Dialog title={title} onClose={onClose} anchor={anchor} className="w-[min(60rem,calc(100vw-16px))]">
      <FilterGrid {...grid} />
    </Dialog>
  );
}

/** Rendered inside the Dialog, so it receives the controller while the popover is open. */
function FilterGrid({ allLabel, options, selected, onPick }: Pick<FilterPopoverProps, 'allLabel' | 'options' | 'selected' | 'onPick'>) {
  const choices: { label: string; value: string | undefined }[] = [
    { label: allLabel, value: undefined },
    ...options.map((option) => ({ label: option, value: option })),
  ];
  const [activeIndex, setActiveIndex] = useState(() => Math.max(choices.findIndex((choice) => choice.value === selected), 0));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const last = choices.length - 1;

  // Focus follows the highlighted option, so keyboard, controller and Tab agree.
  useEffect(() => {
    buttons.current[activeIndex]?.focus();
  }, [activeIndex]);

  /** Columns as laid out right now: the grid narrows with the window. */
  const columns = () => {
    const firstTop = buttons.current[0]?.offsetTop;
    return Math.max(buttons.current.filter((button) => button?.offsetTop === firstTop).length, 1);
  };

  const move = (direction: Move) => {
    const step = direction === 'LEFT' || direction === 'RIGHT' ? 1 : columns();
    const delta = direction === 'LEFT' || direction === 'UP' ? -step : step;
    setActiveIndex((current) => Math.min(Math.max(current + delta, 0), last));
  };

  useGamepad({
    onButtonDown: (button) => {
      if (button === 'A') onPick(choices[activeIndex]?.value);
      if (button === 'LEFT' || button === 'RIGHT' || button === 'UP' || button === 'DOWN') move(button);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = KEY_MOVES[event.key];
    if (direction) {
      event.preventDefault();
      move(direction);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4" onKeyDown={handleKeyDown}>
      {choices.map((choice, index) => {
        const isSelected = choice.value === selected;
        return (
          <button
            key={choice.label}
            ref={(element) => { buttons.current[index] = element; }}
            type="button"
            aria-pressed={isSelected}
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => onPick(choice.value)}
            onFocus={() => setActiveIndex(index)}
            className={`flex items-center gap-2 rounded-[var(--theme-radius-md)] border px-3 py-2 text-left text-sm font-bold leading-tight text-[var(--theme-text)] transition-colors ${FOCUS_RING} hover:bg-[var(--theme-primary-container)] ${
              isSelected
                ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-container)]'
                : 'border-[var(--theme-outline)] bg-[var(--theme-surface)]'
            }`}
          >
            <span className="min-w-0 flex-1">{choice.label}</span>
            {isSelected ? <Icon icon={Check} size="sm" /> : null}
          </button>
        );
      })}
    </div>
  );
}
