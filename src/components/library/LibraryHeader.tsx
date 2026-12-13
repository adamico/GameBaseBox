"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { SubGenrePickerModal } from '../SubGenrePickerModal';
import type { GameFilters } from '../../lib/tauri-bridge';
import type { LibraryViewMode } from '../../hooks/useLibraryBrowserState';
import { getVisibleSubGenres } from '../../lib/subgenre-display';
import { PlatformSwitcher } from '../PlatformSwitcher';
import type { PlatformId } from '../../types/platform';
import { useTranslation } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';
import { Dices, LayoutGrid, List, Power, Settings } from 'lucide-react';
import { Button, controlHeight, FOCUS_RING } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';

interface LibraryHeaderProps {
  filters: GameFilters;
  genres: string[];
  subGenres: string[];
  onExit: () => void;
  onFiltersChange: Dispatch<SetStateAction<GameFilters>>;
  onOpenSettings: () => void;
  onPlatformSelect: (platformId: PlatformId) => void;
  onSearchChange: (value: string) => void;
  onViewModeChange: (viewMode: LibraryViewMode) => void;
  searchInput: string;
  activePlatformId: PlatformId;
  viewMode: LibraryViewMode;
  onSelectRandomGame?: () => void;
}

export function LibraryHeader({
  filters,
  genres,
  subGenres,
  onExit,
  onFiltersChange,
  onOpenSettings,
  onPlatformSelect,
  onSearchChange,
  onViewModeChange,
  searchInput,
  activePlatformId,
  viewMode,
  onSelectRandomGame,
}: LibraryHeaderProps) {
  const [isSubGenrePickerOpen, setIsSubGenrePickerOpen] = useState(false);
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isC64Edition = theme.id === 'c64-edition';
  const isCyberpunkCrt = theme.id === 'cyberpunk-crt';
  const { hasOverflow, visibleSubGenres } = useMemo(
    () => getVisibleSubGenres(subGenres, filters.subGenre, 11),
    [filters.subGenre, subGenres],
  );

  return (
    <>
      <header
        data-testid="library-header"
        className={`theme-panel sticky top-0 z-10 border-b border-[var(--theme-outline-variant)] bg-[var(--theme-surface)] px-4 py-3 shadow-lg backdrop-blur-2xl sm:px-8 sm:py-4 ${isCyberpunkCrt ? 'cyberpunk-crt-header' : ''}`}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex shrink-0 flex-col">
            <h1 className="bg-gradient-to-r from-[var(--theme-primary)] to-[var(--theme-secondary)] bg-clip-text text-4xl font-black italic leading-none tracking-tighter text-transparent">
              GBBox
            </h1>
            <div className="ml-1 text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--theme-text-muted)]">
              GameBase Box
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PlatformSwitcher activePlatformId={activePlatformId} framed={false} onPlatformSelect={onPlatformSelect} />
            {onSelectRandomGame ? (
              <Tooltip content={t('common.randomGameTooltip')}>
                <Button
                  variant="icon"
                  aria-label={t('common.randomGame')}
                  data-testid="random-game-button"
                  onClick={onSelectRandomGame}
                >
                  <Icon icon={Dices} />
                </Button>
              </Tooltip>
            ) : null}
          </div>

          <div className="ml-auto flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:flex-none sm:flex-nowrap">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <input
                type="text"
                placeholder={t('library.quickSearch')}
                value={searchInput}
                onChange={(event) => onSearchChange(event.target.value)}
                className={`peer ${controlHeight('md')} w-full rounded-[var(--theme-radius-lg)] border border-[var(--theme-outline)] bg-[var(--theme-background)] px-4 text-sm font-bold text-[var(--theme-text)] transition-colors placeholder:text-[var(--theme-text-muted)] focus:border-[var(--theme-primary)] ${FOCUS_RING} sm:w-56 xl:w-72 ${isC64Edition ? 'pr-10 font-mono uppercase tracking-[0.14em]' : ''}`}
              />
              {isC64Edition ? <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 hidden h-5 w-2 -translate-y-1/2 bg-[var(--theme-primary)] peer-focus:block animate-[cursor-blink_1s_steps(1,end)_infinite]" data-testid="c64-search-cursor" /> : null}
            </div>

            <div role="group" aria-label={t('library.viewMode')} aria-keyshortcuts="V" className="flex items-center gap-1">
              <Button variant="toggle" pressed={viewMode === 'grid'} onClick={() => onViewModeChange('grid')}>
                <Icon icon={LayoutGrid} size="sm" />
                {t('library.grid')}
              </Button>
              <Button variant="toggle" pressed={viewMode === 'list'} onClick={() => onViewModeChange('list')}>
                <Icon icon={List} size="sm" />
                {t('library.list')}
              </Button>
              <kbd
                aria-hidden="true"
                className="ml-1 rounded-[var(--theme-radius-sm)] border border-[var(--theme-outline)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--theme-text-muted)]"
              >
                V
              </kbd>
            </div>

            <Tooltip content={t('navigation.settings')}>
              <Button variant="icon" aria-label={t('navigation.settings')} onClick={onOpenSettings}>
                <Icon icon={Settings} />
              </Button>
            </Tooltip>

            <Tooltip content={t('common.exitApplication')}>
              <Button variant="icon" aria-label={t('common.exitApplication')} onClick={onExit}>
                <Icon icon={Power} />
              </Button>
            </Tooltip>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 overflow-hidden">
        <div className="shrink-0 text-[10px] font-black uppercase tracking-[0.22em] text-[var(--theme-text-muted)]">{t('library.genre')}</div>
        <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto">
          {genres.map((genre) => {
            const isSelected = filters.genre === genre;
            return (
              <button
                key={genre}
                onClick={() =>
                  onFiltersChange((previous) => ({
                    ...previous,
                    genre: previous.genre === genre ? undefined : genre,
                    subGenre: undefined,
                    searchQuery: searchInput.trim().length >= 2 ? undefined : previous.searchQuery,
                  }))
                }
                className={`rounded-md border px-4 py-1.5 text-xs font-bold transition-all ${
                  isSelected
                    ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-container)] text-[var(--theme-primary)]'
                    : 'border-[var(--theme-outline-variant)] bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:border-[var(--theme-outline)] hover:text-[var(--theme-text)]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
        </div>

        {filters.genre && subGenres.length > 0 ? (
          <div className="mt-3 flex items-center gap-3 overflow-hidden">
          <div className="shrink-0 text-[10px] font-black uppercase tracking-[0.22em] text-[var(--theme-text-muted)]">{t('library.subGenre')}</div>
          <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto">
            {visibleSubGenres.map((subGenre) => {
              const isSelected = filters.subGenre === subGenre;
              return (
                <button
                  key={subGenre}
                  onClick={() =>
                    onFiltersChange((previous) => ({
                      ...previous,
                      subGenre: previous.subGenre === subGenre ? undefined : subGenre,
                      searchQuery: searchInput.trim().length >= 2 ? undefined : previous.searchQuery,
                    }))
                  }
                  className={`rounded-md border px-4 py-1.5 text-xs font-bold transition-all ${
                    isSelected
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-container)] text-[var(--theme-primary)]'
                      : 'border-[var(--theme-outline-variant)] bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:border-[var(--theme-outline)] hover:text-[var(--theme-text)]'
                  }`}
                >
                  {subGenre}
                </button>
              );
            })}
            {hasOverflow ? (
              <button
                type="button"
                onClick={() => setIsSubGenrePickerOpen(true)}
                className="rounded-[var(--theme-radius-md)] border border-[var(--theme-primary)] bg-[var(--theme-primary-container)] px-4 py-1.5 text-xs font-bold text-[var(--theme-primary)] transition-all hover:bg-[var(--theme-surface)]"
              >
                {t('common.more')}
              </button>
            ) : null}
          </div>
          </div>
        ) : null}
      </header>

      <SubGenrePickerModal
        key={`${filters.genre ?? 'none'}:${filters.subGenre ?? 'none'}:${isSubGenrePickerOpen ? 'open' : 'closed'}`}
        isOpen={isSubGenrePickerOpen}
        onClose={() => setIsSubGenrePickerOpen(false)}
        onSelect={(subGenre) => {
          onFiltersChange((previous) => ({
            ...previous,
            subGenre,
            searchQuery: searchInput.trim().length >= 2 ? undefined : previous.searchQuery,
          }));
          setIsSubGenrePickerOpen(false);
        }}
        selectedSubGenre={filters.subGenre}
        subGenres={subGenres}
        title={filters.genre ? `${filters.genre} ${t('library.subGenres')}` : t('library.chooseSubGenre')}
      />
    </>
  );
}
