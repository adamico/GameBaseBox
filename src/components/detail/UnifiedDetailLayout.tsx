"use client";
import { buildPlatformAssetPath } from '../../lib/platform-launch';
import { C64GameSettings } from '../settings/C64GameSettings';
import { WasmPlayer } from '../WasmPlayer';
import type { DetailLayoutProps } from '../DetailView';
import { C64ShaderBackground } from './C64ShaderBackground';
import { BigBoxFooter } from '../bigbox/BigBoxFooter';
import { DetailDebugLabel } from './DetailDebugLabel';
import { useUnifiedDetailViewModel } from './useUnifiedDetailViewModel';
import { ArrowLeft, Heart, TriangleAlert, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { CyberpunkDetailLayout } from './layouts/CyberpunkDetailLayout';
import { C64DetailLayout } from './layouts/C64DetailLayout';
import { StandardDetailLayout } from './layouts/StandardDetailLayout';

export function UnifiedDetailLayout(props: DetailLayoutProps) {
  const vm = useUnifiedDetailViewModel(props);
  const {
    game,
    onBack,
    nav,
    isFavorite,
    onToggleFavorite,
    fullscreenLayout,
    t,
    settings,
    launchWarning,
    setLaunchWarning,
    isC64,
    isCyberpunk,
    isArcade,
    availableTabs,
    visibleTab,
    selectTab,
    selectedVersion,
    detailLayout,
    shellMaxWidth,
    topBarPaddingX,
    topBarPaddingY,
    topBarHeight,
    showWasm,
    setShowWasm,
    bgStyle,
  } = vm;

  return (
    <div
      className="relative isolate h-full w-full overflow-hidden text-theme-text font-sans selection:bg-theme-primary/30 selection:text-theme-text"
      style={{
        background: bgStyle,
        backgroundColor: isC64 ? 'transparent' : 'var(--theme-background)',
      }}
    >
      {isC64 && settings.c64RasterLines !== false && <C64ShaderBackground />}
      {/* Mesh lines for Arcade void, scanlines for Cyberpunk/others */}
      {isArcade && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.018) 0, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 100%), linear-gradient(180deg, rgba(255,255,255,0.018) 0, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 100%)',
            backgroundSize: '88px 88px',
            maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.5), rgba(0,0,0,0.12))',
          }}
        />
      )}

      {isCyberpunk && <div className="scanlines-overlay opacity-60"></div>}

      {/* Three rows: the top bar, the content (fills what is left, panels scroll inside
          themselves) and the Hint bar, which therefore always stays fully visible. */}
      <div className="relative z-10 grid h-full w-full grid-rows-[auto_minmax(0,1fr)_auto]">
        {/* A solid backing: text in the top bar never sits on the animated background. */}
        <header
          data-testid="detail-top-bar"
          className="relative z-10 border-b border-theme-outline-variant bg-theme-background"

          style={{ minHeight: topBarHeight }}
        >
          <div
            className="mx-auto flex h-full items-center gap-4"
            style={{ maxWidth: shellMaxWidth, paddingInline: topBarPaddingX, paddingBlock: topBarPaddingY }}
          >
            <div className="flex min-w-0 items-center gap-4">
              <Button variant="secondary" size="sm" onClick={onBack} className="uppercase tracking-[0.18em]">
                <Icon icon={ArrowLeft} size="sm" />
                <span>{t('navigation.library')}</span>
              </Button>
              <div className="hidden h-8 w-px bg-theme-outline/20 md:block" />
              <div className="flex min-w-0 flex-col">
                <h1
                  className="font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-theme-primary to-theme-secondary leading-none"
                  style={{ fontSize: 'clamp(1.9rem,2.35vw,2.9rem)' }}
                >
                  GBBox
                </h1>
                <div
                  className="ml-1 text-[10px] font-bold uppercase tracking-[0.3em] text-theme-text-muted"
                >
                  GameBase Box
                </div>
              </div>
            </div>

            <nav role="tablist" className="ml-auto flex min-w-0 items-center justify-end gap-2 sm:gap-3">
              {availableTabs.map((tab) => {
                const active = visibleTab === tab;
                const label = tab === 'game' ? t('detail.info') : t('detail.extras');
                return (
                  <Button
                    key={tab}
                    role="tab"
                    aria-selected={active}
                    size="sm"
                    variant="secondary"
                    onClick={() => selectTab(tab)}
                    // Selected: full text colour with a primary border; the others recede to muted text.
                    className={`uppercase tracking-[0.18em] ${active ? 'border-theme-primary' : 'border-transparent bg-transparent text-theme-text-muted hover:text-theme-text'}`}
                  >
                    <span data-tab-label>{label}</span>
                  </Button>
                );
              })}
            </nav>

            {settings.activePlatformId === 'c64' && <C64GameSettings key={String(game.id)} gameId={String(game.id)} className={nav.focusCls('emulation-settings')} />}
            <Button
              variant="icon"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? t('detail.unfavorite') : t('detail.favorite')}
              title={isFavorite ? t('detail.unfavorite') : t('detail.favorite')}
              className={`ml-2 text-theme-primary ${nav.focusCls('favorite')}`}
            >
              <Icon icon={Heart} className={isFavorite ? 'fill-current' : undefined} />
            </Button>
          </div>
        </header>

        <div
          data-testid="detail-content"
          className="relative z-10 mx-auto h-full min-h-0 w-full overflow-hidden"
          style={{
            maxWidth: shellMaxWidth,
            paddingInline: detailLayout?.shellPaddingX ?? fullscreenLayout?.contentPaddingX ?? 18,
            paddingBlock: detailLayout?.shellPaddingY ?? fullscreenLayout?.contentGap ?? 18,
          }}
        >
          {isCyberpunk ? (
            <CyberpunkDetailLayout vm={vm} />
          ) : isC64 ? (
            <C64DetailLayout vm={vm} />
          ) : (
            <StandardDetailLayout vm={vm} />
          )}
        </div>

        <BigBoxFooter context="detail" placement="inline" />
      </div>

      <DetailDebugLabel label={detailLayout?.debugLabel} />

      {launchWarning && (
        <div className="fixed bottom-12 right-6 z-[300] flex max-w-md items-center gap-3 rounded-theme-xl border border-amber-500/60 bg-black/95 px-5 py-3.5 text-xs text-amber-200 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-4 duration-300">
          <Icon icon={TriangleAlert} className="shrink-0" />
          <span className="flex-1 leading-relaxed">{launchWarning}</span>
          <button
            type="button"
            onClick={() => setLaunchWarning(null)}
            aria-label={t('common.close')}
            className="shrink-0 rounded-theme p-1 text-xs text-theme-text-muted hover:text-white"
          >
            <Icon icon={X} size="sm" />
          </button>
        </div>
      )}

      {showWasm && (
        <WasmPlayer
          romPath={buildPlatformAssetPath(
            settings,
            selectedVersion?.source ?? 'roms',
            selectedVersion?.relativePath || game.filename || game.gameFilename || ''
          )}
          platformId={settings.activePlatformId}
          onClose={() => setShowWasm(false)}
        />
      )}
    </div>
  );
}
