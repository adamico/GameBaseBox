"use client";

import { useEffect, useRef } from 'react';
import { ImageSlider } from '../ImageSlider';
import type { Game } from '../../types/game';
import { useTranslation } from '../../i18n/I18nContext';
import { followFocusedCard } from '../../lib/rail-scroll';
import { Heart } from 'lucide-react';
import { Icon } from '../ui/Icon';

interface C64EditionGridProps {
  activeAlphabetRailId?: string | null;
  alphabetSections?: Array<{ id: string; label: string; games: Game[] }>;
  games: Game[];
  recentGames: Game[];
  favoriteGames: Game[];
  classicGames: Game[];
  onSelectGame: (game: Game) => void;
  isFavorite: (gameId: string) => boolean;
  toggleFavorite: (gameId: string) => void;
  alphabetLabel?: string;
  searchInput?: string;
  totalGameCount?: number;
  focusedGameId?: string | null;
  focusedRailId?: string | null;
  focusedIndex?: number;
  gridColumns?: number;
  onEndReached?: () => void | Promise<void>;
}

function getStudio(game: Game) {
  if (game.publisher?.name && game.publisher.name !== '(Not Published)') return game.publisher.name;
  if (game.developer?.name && game.developer.name !== '(Unknown)') return game.developer.name;
  return 'READY.';
}

const BLINKING_CURSOR = 'animate-[cursor-blink_1s_steps(1,end)_infinite]';

function C64FocusTitle({ game }: { game: Game }) {
  return (
    <div className="mt-1 flex min-h-16 w-full items-center gap-3 bg-[var(--theme-focus)] px-4 py-3 text-[var(--theme-background)]" data-testid="c64-focused-title-strip">
      <div className="min-w-0 truncate font-mono text-base font-black uppercase tracking-wide sm:text-xl" data-testid="c64-focused-title">{game.name}</div>
      <span aria-hidden="true" className={`ml-auto min-h-8 w-4 shrink-0 self-stretch bg-[var(--theme-background)] ${BLINKING_CURSOR}`} data-testid="c64-blinking-cursor" />
    </div>
  );
}

/**
 * A Library tile's caption. Focused, it turns into the focus-coloured title
 * strip with a blinking cursor; in both states it keeps the favourite heart so
 * the mouse can reach it whether or not the tile has Focus (ADR 0001). The
 * title wraps instead of growing, so a focused tile never truncates more than
 * an idle one.
 */
function C64TileCaption({ favorite, focused, game, onToggleFavorite }: { favorite: boolean; focused: boolean; game: Game; onToggleFavorite: () => void }) {
  return (
    <div
      className={`mt-1 flex items-start gap-1 px-1 py-1 ${focused ? 'bg-[var(--theme-focus)] text-[var(--theme-background)]' : ''}`}
      data-testid={focused ? 'c64-focused-title-strip' : undefined}
    >
      <div className="min-w-0 flex-1">
        <div
          className={`font-mono text-[10px] font-black uppercase tracking-wider ${focused ? 'line-clamp-2 break-words' : 'truncate text-[var(--theme-primary)]'}`}
          data-testid={focused ? 'c64-focused-title' : 'c64-tile-title'}
        >
          {game.name}
        </div>
        <div className={`flex items-center gap-1 font-mono text-[9px] uppercase ${focused ? '' : 'text-[var(--theme-text-muted)]'}`} data-testid="c64-tile-year">
          {game.year || 'READY.'}
          {focused ? <span aria-hidden="true" className={`inline-block h-2.5 w-1.5 bg-current ${BLINKING_CURSOR}`} data-testid="c64-blinking-cursor" /> : null}
        </div>
      </div>
      <button
        aria-label={`Toggle favorite for ${game.name}`}
        aria-pressed={favorite}
        className={`-mr-1 -mt-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center outline-offset-1 focus-visible:outline-solid focus-visible:outline-2 ${focused ? 'focus-visible:outline-[var(--theme-background)]' : 'text-[var(--theme-tertiary)] hover:text-[var(--theme-primary)] focus-visible:outline-[var(--theme-focus)]'}`}
        data-testid="c64-favorite-button"
        onClick={(event) => { event.stopPropagation(); onToggleFavorite(); }}
      >
        <Icon icon={Heart} size="sm" className={favorite ? 'fill-current' : undefined} />
      </button>
    </div>
  );
}

function C64Rail({ games, focusedGameId, onSelectGame, railId, title }: Pick<C64EditionGridProps, 'onSelectGame'> & { focusedGameId?: string | null; games: Game[]; railId: string; title: string }) {
  const railScrollRef = useRef<HTMLDivElement>(null);

  const scrollRail = (direction: 'previous' | 'next') => {
    const rail = railScrollRef.current;
    if (!rail) return;
    rail.scrollBy({ behavior: 'smooth', left: (direction === 'next' ? 1 : -1) * rail.clientWidth * 0.8 });
  };

  useEffect(() => {
    if (!focusedGameId) return;
    const rail = railScrollRef.current;
    const focusedCard = rail?.querySelector(`[data-game-id="${focusedGameId}"]`);
    if (rail && focusedCard instanceof HTMLElement) {
      followFocusedCard(rail, focusedCard);
    }
  }, [focusedGameId]);

  return (
    <section className="c64-game-rail" data-rail-id={railId}>
      <div className="mb-4 flex items-center gap-3">
        <div className="h-5 w-5 bg-[var(--theme-primary)]" />
        <h2 className="font-mono text-xl font-black tracking-tight text-[var(--theme-primary)] sm:text-2xl">{title}</h2>
        <div className="h-px flex-1 bg-[var(--theme-outline-variant)]" />
        <div className="flex shrink-0 gap-2">
          <button aria-label={`Previous ${title} games`} className="flex h-9 w-9 items-center justify-center border-2 border-[var(--theme-primary)] bg-black font-mono text-xl font-black text-[var(--theme-primary)] transition-colors hover:bg-[var(--theme-focus)] hover:text-[var(--theme-background)]" onClick={() => scrollRail('previous')}>‹</button>
          <button aria-label={`Next ${title} games`} className="flex h-9 w-9 items-center justify-center border-2 border-[var(--theme-primary)] bg-black font-mono text-xl font-black text-[var(--theme-primary)] transition-colors hover:bg-[var(--theme-focus)] hover:text-[var(--theme-background)]" onClick={() => scrollRail('next')}>›</button>
        </div>
      </div>
      {games.length > 0 ? (
        <div ref={railScrollRef} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3" data-testid="c64-rail-scroll">
          {games.map((game) => {
            const focused = focusedGameId === game.id.toString();
            return (
                <article
                  key={`${title}-${game.id}`}
                  className={`group flex-none snap-start cursor-pointer border-[6px] bg-black p-1 transition-colors ${focused ? 'border-[var(--theme-focus)] outline-solid outline-[3px] outline-offset-2 outline-[var(--theme-focus)]' : 'border-[var(--theme-outline-variant)] hover:border-[var(--theme-focus)]'}`}
                  data-game-id={game.id.toString()}
                  data-testid={focused ? 'c64-focused-rail-card' : 'c64-rail-card'}
                  onClick={() => onSelectGame(game)}
                  style={{ width: 'clamp(300px, 32vw, 440px)' }}
                >
                  <div className="aspect-video overflow-hidden border-4 border-[var(--theme-outline-variant)] bg-black" data-testid="c64-recent-media">
                <ImageSlider type="screenshot" filename={game.screenshotFilename} alt={game.name} className="h-full w-full object-cover" />
                  </div>
                  {focused ? <C64FocusTitle game={game} /> : (
                    <div className="mt-1 flex items-center justify-between gap-3 bg-[var(--theme-primary-container)] px-3 py-2">
                      <div className="min-w-0">
                        <div className="truncate font-mono text-xs font-black uppercase tracking-wider text-[var(--theme-primary)]">{game.name}</div>
                        <div className="truncate font-mono text-[10px] uppercase tracking-wider text-[var(--theme-text-muted)]">{getStudio(game)}</div>
                      </div>
                      <span className="font-mono text-xs text-[var(--theme-secondary)]">RUN</span>
                    </div>
                  )}
                </article>
            );
          })}
        </div>
      ) : (
        <div className="border-4 border-dashed border-[var(--theme-outline-variant)] p-5 font-mono text-sm text-[var(--theme-text-muted)]">NO {title.toUpperCase()} LOADED.</div>
      )}
    </section>
  );
}

export function C64EditionGrid({
  activeAlphabetRailId,
  alphabetLabel,
  alphabetSections,
  classicGames,
  favoriteGames,
  focusedGameId,
  focusedRailId,
  games,
  gridColumns,
  recentGames,
  searchInput,
  onSelectGame,
  isFavorite,
  toggleFavorite,
  focusedIndex = -1,
  onEndReached,
}: C64EditionGridProps) {
  const { t } = useTranslation();
  const endSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onEndReached || !endSentinelRef.current || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void onEndReached();
    }, { rootMargin: '400px 0px' });
    observer.observe(endSentinelRef.current);
    return () => observer.disconnect();
  }, [onEndReached]);

  const librarySections = alphabetSections ?? [{ id: 'c64-library', label: alphabetLabel ?? t('navigation.library').toUpperCase(), games }];

  const isSearching = Boolean(searchInput?.trim() && searchInput.trim().length >= 2);

  return (
    <div className="c64-edition-grid grid gap-8 px-4 pb-24 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)] lg:px-8" data-c64-presentation="monitor" data-testid="c64-edition-grid">
      {!isSearching && (
        <>
          <C64Rail games={recentGames} focusedGameId={focusedRailId === 'recent' ? focusedGameId : null} onSelectGame={onSelectGame} railId="recent" title={t('library.recentRail')} />
          <C64Rail games={favoriteGames} focusedGameId={focusedRailId === 'favorites' ? focusedGameId : null} onSelectGame={onSelectGame} railId="favorites" title={t('library.c64FavoriteRail')} />
          <C64Rail games={classicGames} focusedGameId={focusedRailId === 'classics' ? focusedGameId : null} onSelectGame={onSelectGame} railId="classics" title={t('library.classicsRail')} />
        </>
      )}

      {librarySections.map((section, sectionIndex) => {
        const targetRailId = activeAlphabetRailId ?? alphabetSections?.[0]?.id;
        const shouldRender = isSearching || targetRailId === undefined || targetRailId === section.id || section.id === 'search-results';
        const displayGames = shouldRender ? section.games : [];

        return (
          <section key={section.id} className="c64-library-romset" data-rail-id={section.id}>
            <div className="mb-4 flex items-center gap-3">
              <div className="h-5 w-5 bg-[var(--theme-secondary)]" />
              <h2 className="font-mono text-xl font-black tracking-tight text-[var(--theme-secondary)] sm:text-2xl">{section.label}</h2>
              <div className="h-px flex-1 bg-[var(--theme-outline-variant)]" />
            </div>
            <div
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8"
              style={gridColumns && gridColumns > 2 ? { gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))` } : undefined}
            >
              {displayGames.map((game, index) => {
              const focused = focusedRailId
                ? focusedRailId === section.id && (focusedIndex === index || focusedGameId === game.id.toString())
                : focusedIndex === index;
              const favorite = isFavorite(game.id.toString());
              return (
                <article
                  key={`${section.id}-${game.id}-${index}`}
                  className={`group relative cursor-pointer border-4 bg-black p-1 transition-colors ${focused ? 'border-[var(--theme-focus)] outline-solid outline-[3px] outline-offset-2 outline-[var(--theme-focus)]' : 'border-[var(--theme-outline-variant)] hover:border-[var(--theme-primary)]'}`}
                  data-focused={focused ? 'true' : 'false'}
                  data-library-index={alphabetSections ? undefined : index}
                  data-testid="c64-rom-card"
                  onClick={() => onSelectGame(game)}
                  style={{ contentVisibility: 'auto', containIntrinsicSize: '0 300px' }}
                >
                  <div className="aspect-[3/4] overflow-hidden bg-black" data-testid="c64-rom-media">
                    <ImageSlider defer type="screenshot" filename={game.screenshotFilename} alt={`${game.name} cover graphic`} className="h-full w-full object-contain opacity-85 transition-opacity group-hover:opacity-100" />
                  </div>
                  <C64TileCaption favorite={favorite} focused={focused} game={game} onToggleFavorite={() => toggleFavorite(game.id.toString())} />
                </article>
              );
            })}
          </div>
          {onEndReached && sectionIndex === librarySections.length - 1 ? <div ref={endSentinelRef} aria-hidden="true" className="h-px" /> : null}
        </section>
      );
    })}
    </div>
  );
}
