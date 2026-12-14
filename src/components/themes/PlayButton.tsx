"use client";

import { useState } from 'react';
import { launchEmulator } from '../../lib/tauri-bridge';
import { useSettings } from '../../contexts/SettingsContext';
import { Game } from '../../types/game';
import { WasmPlayer } from '../WasmPlayer';
import { DetailNavigationHook } from '../../hooks/useDetailNavigation';
import { buildLaunchRequest, buildPlatformAssetPath, getPlatformLaunchSettings } from '../../lib/platform-launch';
import { supportsEmbeddedEmulation } from '../../lib/platform-capabilities';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from '../../i18n';
import { ExternalLink, Play, TriangleAlert } from 'lucide-react';
import { Icon } from '../ui/Icon';

export interface PlayLaunchTarget {
  label?: string;
  relativePath: string;
  source: 'extras' | 'roms';
}

interface PlayButtonProps {
  game: Game;
  launchTarget?: PlayLaunchTarget | null;
  nav?: DetailNavigationHook;
  compact?: boolean;
}

/** Pointer on hover, a key-press sink while held, dimmed and not-allowed when disabled. */
const PRESS_STATES_CLS =
  'enabled:cursor-pointer enabled:active:translate-y-0.5 enabled:active:scale-[0.99] enabled:active:brightness-95 disabled:cursor-not-allowed disabled:opacity-60';

export function PlayButton({ game, launchTarget, nav, compact = false }: PlayButtonProps) {
  const { markAsPlayed, settings } = useSettings();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [status, setStatus] = useState<'idle' | 'launching' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [showWasm, setShowWasm] = useState(false);

  const romRelativePath = launchTarget?.relativePath || game.filename || game.gameFilename || '';
  const launchSource = launchTarget?.source ?? 'roms';
  const romPath = buildPlatformAssetPath(settings, launchSource, romRelativePath);
  const platformLaunchSettings = getPlatformLaunchSettings(settings);
  const canPlayEmbedded = supportsEmbeddedEmulation(settings.activePlatformId);

  const handlePlayNative = async () => {
    if (!platformLaunchSettings.emulatorPath) {
      setStatus('error');
      setMessage(`No emulator configured. Set your ${platformLaunchSettings.providerLabel} path in Settings.`);
      setTimeout(() => setStatus('idle'), 4000);
      return;
    }

    if (platformLaunchSettings.isRetroarch && !platformLaunchSettings.corePath) {
      setStatus('error');
      setMessage('RetroArch requires a Core (DLL/SO). Please select one in the platform paths settings.');
      setTimeout(() => setStatus('idle'), 6000);
      return;
    }

    if (!romRelativePath) {
      setStatus('error');
      setMessage('No ROM file linked to this game.');
      setTimeout(() => setStatus('idle'), 4000);
      return;
    }

    if (settings.activePlatformId === 'atarist') {
      const isHardDisk = /harddisk|hdold/i.test(romRelativePath) || /harddisk/i.test(game.filename || '');
      const bootDisk = settings.platformSettings.atarist?.folders.bootDiskPath?.trim();
      if (isHardDisk && !bootDisk) {
        setStatus('error');
        setMessage(t('settings.atariStBootDiskMissingWarning'));
        setTimeout(() => setStatus('idle'), 6000);
        return;
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('game-launch'));
    }

    setStatus('launching');
    try {
      const result = await launchEmulator(buildLaunchRequest(settings, launchSource, romRelativePath, game));

      if (result.success) {
        setStatus('success');
        setMessage(result.message);
        markAsPlayed(game.id.toString());
      } else {
        setStatus('error');
        setMessage(result.message);
      }
    } catch (err) {
      setStatus('error');
      setMessage(String(err));
    }
    setTimeout(() => setStatus('idle'), 4000);
  };

  const isArcade = theme.id === 'arcade-void';

  const nativeButtonStyles: Record<typeof status, string> = {
    idle:      isArcade
      ? 'border-theme-primary bg-theme-primary text-[#00363e] shadow-[0_0_15px_var(--theme-primary-muted)] hover:shadow-[0_0_25px_var(--theme-primary)] hover:scale-[1.02]'
      : 'border-theme-primary bg-theme-primary text-theme-surface shadow-[0_0_0_1px_var(--theme-primary-container)_inset] hover:brightness-110',
    launching: 'border-theme-outline-variant bg-theme-surface text-theme-text-muted cursor-not-allowed opacity-60',
    success:   'border-emerald-300/60 bg-emerald-950/45 text-emerald-100',
    error:     'border-rose-400/55 bg-rose-950/45 text-rose-100',
  };

  const nativeIconStyles: Record<typeof status, string> = {
    idle: isArcade ? 'text-[#00363e]' : 'text-theme-surface',
    launching: 'text-theme-text-muted',
    success: 'text-emerald-100',
    error: 'text-rose-100',
  };

  const nativeProviderLabel = platformLaunchSettings.configuredEmulatorName;

  const buttonLabel: Record<typeof status, string> = {
    idle:      nativeProviderLabel ? t('detail.launchWith', { emulator: nativeProviderLabel }) : t('detail.externalLaunch'),
    launching: t('common.loading'),
    success:   t('common.success'),
    error:     t('common.error'),
  };

  const handlePlayWeb = () => {
    if (!canPlayEmbedded) {
      return;
    }

    if (!romRelativePath) {
      setStatus('error');
      setMessage('No ROM file linked to this game.');
      setTimeout(() => setStatus('idle'), 4000);
      return;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('game-launch'));
    }

    markAsPlayed(game.id.toString());
    setShowWasm(true);
  };

  const buttonMinHeight = compact ? '56px' : '66px';
  const iconWrapClass = compact ? 'h-8 w-8' : 'h-9 w-9';
  const buttonPaddingClass = compact ? 'px-4 py-2.5' : 'px-5 py-3';
  const buttonGridClass = compact ? 'grid-cols-[32px_minmax(0,1fr)_auto]' : 'grid-cols-[36px_minmax(0,1fr)_auto]';
  const labelClass = compact
    ? 'text-[12px] uppercase tracking-[0.16em] leading-none'
    : 'text-[14px] uppercase tracking-[0.16em] leading-none';
  const webButtonClass = isArcade
    ? 'border-theme-primary bg-transparent text-theme-primary shadow-none hover:bg-theme-primary/10 hover:scale-[1.02]'
    : 'border-theme-primary/70 bg-theme-primary-container text-theme-primary shadow-[0_0_0_1px_var(--theme-primary-container)_inset] hover:border-theme-primary hover:brightness-110';
  const webIconClass = 'text-theme-primary';

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-1 gap-3 w-full">
          <div
            className={`flex-1 rounded-lg transition-all ${nav ? nav.focusCls('play') : ''}`}
          >
            <button
              id="play-game-btn"
              onClick={handlePlayNative}
              disabled={status === 'launching'}
              aria-busy={status === 'launching'}
              className={`grid w-full ${buttonGridClass} items-center gap-3 rounded-[14px] border text-left font-black transition-all ${PRESS_STATES_CLS} ${buttonPaddingClass} ${nativeButtonStyles[status]}`}
              style={{ minHeight: buttonMinHeight }}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-[10px] bg-black/18 ${iconWrapClass} ${nativeIconStyles[status]}`}>
                <Icon icon={ExternalLink} size={compact ? 'md' : 'lg'} />
              </span>
              <span className={`min-w-0 truncate ${labelClass}`}>{buttonLabel[status]}</span>
            </button>
          </div>
          {canPlayEmbedded && (
            <div
              className={`flex-1 rounded-lg transition-all ${nav ? nav.focusCls('play-web') : ''}`}
            >
              <button
                id="play-browser-btn"
                onClick={handlePlayWeb}
                className={`grid w-full ${buttonGridClass} items-center gap-3 rounded-[14px] border text-left font-black transition-all ${PRESS_STATES_CLS} ${buttonPaddingClass} ${webButtonClass}`}
                style={{ minHeight: buttonMinHeight }}
              >
                <span className={`flex shrink-0 items-center justify-center rounded-[10px] bg-black/18 ${iconWrapClass} ${webIconClass}`}>
                  <Icon icon={Play} size={compact ? 'md' : 'lg'} />
                </span>
                <span className={`min-w-0 truncate ${labelClass}`}>{t('detail.playInGbbox')}</span>
              </button>
            </div>
          )}
        </div>

        {message && (
          <p className={`text-[10px] leading-snug text-center ${status === 'error' ? 'text-red-400' : 'text-green-400'}`}>
            {message}
          </p>
        )}
        {!platformLaunchSettings.emulatorPath && status === 'idle' && (
          <p className="flex items-center justify-center gap-1 text-[10px] text-yellow-600">
            <Icon icon={TriangleAlert} size="sm" />
            Desktop emulator not set
          </p>
        )}
      </div>

      {showWasm && canPlayEmbedded && (
        <WasmPlayer
          romPath={romPath}
          platformId={settings.activePlatformId}
          onClose={() => setShowWasm(false)}
        />
      )}
    </>
  );
}
