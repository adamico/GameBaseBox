"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useTheme } from '../contexts/ThemeContext';
import { useGamepad } from '../hooks/useGamepad';
import { useInputMode } from '../hooks/useInputMode';
import { openDirectoryDialog, openFileDialog, openRetroArchCoreFileDialog } from '../lib/tauri-bridge';
import { playUiSoundEffect } from '../lib/ui-sound-effects';
import { AboutSettingsTab } from './settings/AboutSettingsTab';
import { AppearanceSettingsTab } from './settings/AppearanceSettingsTab';
import { DisplaySettingsTab } from './settings/DisplaySettingsTab';
import { MediaSettingsTab } from './settings/MediaSettingsTab';
import { ContentSettingsTab } from './settings/ContentSettingsTab';
import { MaintenanceSettingsTab } from './settings/MaintenanceSettingsTab';
import { PlatformsSettingsTab } from './settings/PlatformsSettingsTab';
import { ReimportConfirmDialog, type ReimportChoice } from './settings/ReimportConfirmDialog';
import { useRequestPlatformReimport } from '../contexts/PlatformReimportContext';
import type { PlatformId } from '../types/platform';
import {
  getEditableSettings,
  getImportedPlatformIds,
  getSettingsTabs,
  type EditableSettings,
  type SettingsTabId,
  type SettingsTabOption,
} from './settings/types';
import { PLATFORM_PROFILES } from '../lib/platform-capabilities';
import { useTranslation } from '../i18n';
import { ArrowLeft, Check, FolderCog, Image, Info, Monitor, Palette, Settings as SettingsIcon, ShieldAlert, Wrench, type LucideIcon } from 'lucide-react';
import { Button, FOCUS_RING } from './ui/Button';
import { Icon } from './ui/Icon';

/** How long the "Saved" confirmation stays up after a change. */
const SAVED_NOTICE_MS = 1500;

const TAB_ICONS: Partial<Record<SettingsTabId, LucideIcon>> = {
  appearance: Palette,
  display: Monitor,
  media: Image,
  content: ShieldAlert,
  platforms: FolderCog,
  maintenance: Wrench,
  about: Info,
};

interface SettingsViewProps {
  onBack: () => void;
  onOpenTigerHeli?: () => void | Promise<void>;
}

type HeaderZone = 'tabs' | 'content' | 'header';

export function SettingsView({ onBack, onOpenTigerHeli }: SettingsViewProps) {
  const { settings, updateSettings } = useSettings();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { isMouseMode, onGamepadInput } = useInputMode();
  const isFullscreenLayout = settings.isFullscreen;
  const [draft, setDraft] = useState<EditableSettings>(() => getEditableSettings(settings));
  const [activeTab, setActiveTab] = useState<SettingsTabId>('appearance');
  const [navZone, setNavZone] = useState<HeaderZone>('tabs');
  const [focusedIdx, setFocusedIdx] = useState(0);
  const settingsTabs = useMemo(() => getSettingsTabs(settings), [settings]);
  const importedPlatformIds = useMemo(() => getImportedPlatformIds(settings), [settings]);
  const [chosenPlatformId, setChosenPlatformId] = useState<PlatformId | null>(null);
  // The Platforms category opens on the active Platform, else the first imported one.
  const selectedPlatformId = [chosenPlatformId, settings.activePlatformId].find(
    (id): id is PlatformId => id != null && importedPlatformIds.includes(id),
  ) ?? importedPlatformIds[0];
  const requestPlatformReimport = useRequestPlatformReimport();
  const [reimportConfirm, setReimportConfirm] = useState<PlatformId | null>(null);
  const [reimportChoice, setReimportChoice] = useState<ReimportChoice>('cancel');

  const isC64Theme = theme.id === 'c64-edition';

  useEffect(() => {
    setDraft(getEditableSettings(settings));
  }, [settings]);

  useEffect(() => {
    if (!settingsTabs.some((tab) => tab.id === activeTab)) {
      setActiveTab('appearance');
      setFocusedIdx(0);
      setNavZone('tabs');
    }
  }, [activeTab, settingsTabs]);

  // Every change applies and saves at once; the notice confirms it.
  const [savedNoticeKey, setSavedNoticeKey] = useState(0);
  const showSavedNotice = useCallback(() => setSavedNoticeKey((key) => key + 1), []);

  useEffect(() => {
    if (savedNoticeKey === 0) return;
    const timer = setTimeout(() => setSavedNoticeKey(0), SAVED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [savedNoticeKey]);

  const setField = useCallback(<K extends keyof EditableSettings>(key: K, value: EditableSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    updateSettings({ [key]: value } as Partial<EditableSettings>);
    showSavedNotice();
  }, [showSavedNotice, updateSettings]);

  const openReimportConfirm = useCallback((platformId: PlatformId) => {
    void playUiSoundEffect('menu-move-1', 0.28);
    setReimportChoice('cancel');
    setReimportConfirm(platformId);
  }, []);

  const cancelReimport = useCallback(() => setReimportConfirm(null), []);

  const confirmReimport = useCallback(() => {
    if (!reimportConfirm || !requestPlatformReimport) return;
    setReimportConfirm(null);
    requestPlatformReimport(reimportConfirm);
  }, [reimportConfirm, requestPlatformReimport]);

  const handleReimportDialogInput = useCallback((input: 'LEFT' | 'RIGHT' | 'SELECT' | 'BACK') => {
    if (input === 'BACK') cancelReimport();
    else if (input === 'SELECT') (reimportChoice === 'confirm' ? confirmReimport : cancelReimport)();
    else setReimportChoice(input === 'RIGHT' ? 'confirm' : 'cancel');
  }, [cancelReimport, confirmReimport, reimportChoice]);

  const focusContent = useCallback(
    (index: number) => {
      if (isMouseMode) {
        setNavZone('content');
        setFocusedIdx(index);
      }
    },
    [isMouseMode],
  );

  // The focus ring shows only after keyboard or controller input (ADR 0001).
  const isContentFocused = useCallback(
    (index: number) => !isMouseMode && navZone === 'content' && focusedIdx === index,
    [isMouseMode, navZone, focusedIdx],
  );

  const browseDirectory = useCallback(async () => openDirectoryDialog(), []);

  const browseFile = useCallback(async () => openFileDialog(), []);
  const browseRetroArchCore = useCallback(async () => openRetroArchCoreFileDialog(), []);

  // Reset focus to top-leftmost element inside the content when active tab changes
  useEffect(() => {
    if (navZone === 'content') {
      const timer = setTimeout(() => {
        const elements = Array.from(
          document.querySelectorAll('.theme-panel [class*="focus-idx-"]')
        ) as HTMLElement[];
        if (elements.length > 0) {
          elements.sort((a, b) => {
            const rectA = a.getBoundingClientRect();
            const rectB = b.getBoundingClientRect();
            if (Math.abs(rectA.top - rectB.top) < 5) {
              return rectA.left - rectB.left;
            }
            return rectA.top - rectB.top;
          });
          const match = Array.from(elements[0].classList).find((c) =>
            c.startsWith('focus-idx-')
          );
          if (match) {
            setFocusedIdx(parseInt(match.split('-')[2], 10));
          }
        } else {
          setFocusedIdx(0);
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [activeTab, navZone]);

  const moveFocus = useCallback(
    (dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
      void playUiSoundEffect('menu-move-1', 0.28);

      if (navZone === 'header') {
        if (dir === 'DOWN') {
          setNavZone('tabs');
          setFocusedIdx(0);
        }
        return;
      }

      if (navZone === 'tabs') {
        if (dir === 'RIGHT') {
          const elements = Array.from(
            document.querySelectorAll('.theme-panel [class*="focus-idx-"]')
          ) as HTMLElement[];
          if (elements.length > 0) {
            elements.sort((a, b) => {
              const rectA = a.getBoundingClientRect();
              const rectB = b.getBoundingClientRect();
              if (Math.abs(rectA.top - rectB.top) < 5) {
                return rectA.left - rectB.left;
              }
              return rectA.top - rectB.top;
            });
            const match = Array.from(elements[0].classList).find((c) =>
              c.startsWith('focus-idx-')
            );
            if (match) {
              const idx = parseInt(match.split('-')[2], 10);
              setFocusedIdx(idx);
              setNavZone('content');
              return;
            }
          }
          return;
        }

        if (dir === 'UP' && focusedIdx === 0) {
          setNavZone('header');
          setFocusedIdx(0);
          return;
        }

        const max = settingsTabs.length - 1;
        if (dir === 'UP') setFocusedIdx((prev) => (prev > 0 ? prev - 1 : max));
        if (dir === 'DOWN') setFocusedIdx((prev) => (prev < max ? prev + 1 : 0));
        return;
      }

      if (navZone === 'content') {
        const elements = Array.from(
          document.querySelectorAll('.theme-panel [class*="focus-idx-"]')
        ) as HTMLElement[];
        const currentEl = document.querySelector(`.theme-panel .focus-idx-${focusedIdx}`) as HTMLElement | null;

        if (currentEl) {
          const currentRect = currentEl.getBoundingClientRect();
          const cx = currentRect.left + currentRect.width / 2;
          const cy = currentRect.top + currentRect.height / 2;

          let bestCandidate: HTMLElement | null = null;
          let minDistance = Infinity;

          for (const el of elements) {
            if (el === currentEl) continue;
            const rect = el.getBoundingClientRect();
            const ex = rect.left + rect.width / 2;
            const ey = rect.top + rect.height / 2;

            const dx = ex - cx;
            const dy = ey - cy;

            if (dir === 'RIGHT' && dx <= 5) continue;
            if (dir === 'LEFT' && dx >= -5) continue;
            if (dir === 'UP' && dy >= -5) continue;
            if (dir === 'DOWN' && dy <= 5) continue;

            let dist = 0;
            if (dir === 'UP' || dir === 'DOWN') {
              dist = Math.abs(dy) * 1.0 + Math.abs(dx) * 2.2;
            } else {
              dist = Math.abs(dx) * 1.0 + Math.abs(dy) * 2.2;
            }

            if (dist < minDistance) {
              minDistance = dist;
              bestCandidate = el;
            }
          }

          if (bestCandidate) {
            const match = Array.from(bestCandidate.classList).find((c) =>
              c.startsWith('focus-idx-')
            );
            if (match) {
              const idx = parseInt(match.split('-')[2], 10);
              setFocusedIdx(idx);
              return;
            }
          }
        }

        if (dir === 'LEFT') {
          setNavZone('tabs');
          setFocusedIdx(settingsTabs.findIndex((tab) => tab.id === activeTab));
        } else if (dir === 'UP') {
          setNavZone('header');
          setFocusedIdx(0);
        }
      }
    },
    [activeTab, focusedIdx, navZone, settingsTabs]
  );

  const handleSelect = useCallback(() => {
    if (navZone === 'header') {
      onBack();
      return;
    }

    if (navZone === 'tabs') {
      setActiveTab(settingsTabs[focusedIdx].id);
      setNavZone('content');
      setFocusedIdx(0);
      return;
    }

    const element = document.querySelector(`.theme-panel .focus-idx-${focusedIdx}`) as HTMLElement | null;
    if (element) {
      element.focus();
      if (element instanceof HTMLSelectElement) {
        element.selectedIndex = (element.selectedIndex + 1) % element.options.length;
        element.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        element.click();
      }
    }
  }, [focusedIdx, navZone, onBack, settingsTabs]);

  // One listener for the life of the view, calling the latest handler. Swapping
  // listeners on re-render dropped the first key after a mouse click, because the
  // switch out of mouse mode re-rendered mid-dispatch and removed the listener.
  const handleKeyDownRef = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDownRef.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  useEffect(() => {
    handleKeyDownRef.current = (event: KeyboardEvent) => {
      onGamepadInput();

      if (reimportConfirm) {
        const input = event.key === 'Escape' ? 'BACK'
          : event.key === 'Enter' ? 'SELECT'
          : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? 'LEFT'
          : event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 'RIGHT'
          : null;
        if (input) {
          event.preventDefault();
          handleReimportDialogInput(input);
        }
        return;
      }

      if (isC64Theme) {
        if (event.key === 'F1') {
          event.preventDefault();
          const tab = settingsTabs[0];
          if (tab) {
            setActiveTab(tab.id);
            setNavZone('content');
            setFocusedIdx(0);
          }
          return;
        }
        if (event.key === 'F3') {
          event.preventDefault();
          const tab = settingsTabs[1];
          if (tab) {
            setActiveTab(tab.id);
            setNavZone('content');
            setFocusedIdx(0);
          }
          return;
        }
        if (event.key === 'F5') {
          event.preventDefault();
          const tab = settingsTabs[2];
          if (tab) {
            setActiveTab(tab.id);
            setNavZone('content');
            setFocusedIdx(0);
          }
          return;
        }
        if (event.key === 'F7') {
          event.preventDefault();
          const tab = settingsTabs[3];
          if (tab) {
            setActiveTab(tab.id);
            setNavZone('content');
            setFocusedIdx(0);
          }
          return;
        }
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        onBack();
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveFocus('UP');
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveFocus('DOWN');
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        moveFocus('LEFT');
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        moveFocus('RIGHT');
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        handleSelect();
      }
    };

  }, [handleSelect, handleReimportDialogInput, moveFocus, onBack, onGamepadInput, isC64Theme, reimportConfirm, settingsTabs]);

  useGamepad({
    onButtonDown: (button) => {
      onGamepadInput();
      if (reimportConfirm) {
        if (button === 'B') handleReimportDialogInput('BACK');
        if (button === 'A') handleReimportDialogInput('SELECT');
        if (button === 'LEFT' || button === 'UP') handleReimportDialogInput('LEFT');
        if (button === 'RIGHT' || button === 'DOWN') handleReimportDialogInput('RIGHT');
        return;
      }
      if (button === 'B' || button === 'START') onBack();
      if (button === 'UP' || button === 'DOWN' || button === 'LEFT' || button === 'RIGHT') moveFocus(button);
      if (button === 'A') handleSelect();

      if (button === 'RB' || button === 'LB') {
        const tabIds = settingsTabs.map((tab) => tab.id);
        const currentIndex = tabIds.indexOf(activeTab);
        const nextIndex =
          button === 'RB'
            ? (currentIndex + 1) % tabIds.length
            : (currentIndex - 1 + tabIds.length) % tabIds.length;
        setActiveTab(tabIds[nextIndex]);
        if (navZone === 'tabs') {
          setFocusedIdx(nextIndex);
        }
      }
    },
  });

  const contentNavProps = {
    isMouseMode,
    onMouseFocus: focusContent,
    isFocused: isContentFocused,
  };

  // F1/F3/F5/F7 jump to the first four categories, in C64 Edition only.
  const getC64KeyHint = (idx: number) => (isC64Theme ? ['F1', 'F3', 'F5', 'F7'][idx] ?? null : null);

  const getTabLabel = (tab: SettingsTabOption) => {
    switch (tab.id) {
      case 'appearance':
        return t('settings.appearance');
      case 'display':
        return t('settings.display');
      case 'media':
        return t('settings.media');
      case 'content':
        return t('settings.content');
      case 'about':
        return t('settings.about');
      case 'maintenance':
        return t('settings.maintenance');
      case 'platforms':
        return t('settings.platforms');
      default:
        return tab.label;
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-theme-background text-theme-text font-sans select-none">
      <div
        className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b ${
          theme.effects.steppedBorders ? 'border-theme-outline border-b-4' : 'border-theme-outline-variant'
        } bg-theme-surface shadow-lg shrink-0 ${
          isFullscreenLayout ? 'px-8 py-5 xl:px-12' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Button
            onClick={onBack}
            size="sm"
            className={!isMouseMode && navZone === 'header' ? 'outline-solid outline-2 outline-offset-2 outline-theme-primary' : ''}
          >
            <Icon icon={ArrowLeft} size="sm" />
            <span className="hidden sm:inline">{t('common.backToLibrary')}</span>
            <span className="sm:hidden">{t('common.back')}</span>
          </Button>
          <h2 className="flex items-center gap-2 text-base sm:text-xl font-black uppercase tracking-widest text-theme-text truncate">
            <Icon icon={SettingsIcon} />
            {t('settings.title')}
          </h2>
        </div>

        <span role="status" className="flex min-h-5 items-center gap-1 text-xs font-bold uppercase tracking-widest text-theme-text">
          {savedNoticeKey > 0 && (
            <>
              <Icon icon={Check} size="sm" />
              {t('common.saved')}
            </>
          )}
        </span>
      </div>

      <div
        className={`flex flex-1 overflow-hidden ${
          isFullscreenLayout
            ? 'w-full gap-8 px-8 py-8 xl:px-12 2xl:gap-10'
            : 'mx-auto w-full max-w-[1600px] gap-6 p-6'
        }`}
      >
        <nav
          aria-label={t('settings.categoriesTitle')}
          className={`flex flex-col pb-4 shrink-0 ${
            isFullscreenLayout ? 'w-[320px] pr-4 2xl:w-[360px]' : 'w-64 pr-2'
          }`}
        >
          <div className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-theme-text-muted">
            {t('settings.categoriesTitle')}
          </div>
          <ul className="flex flex-1 flex-col gap-1 overflow-y-auto min-h-0 p-1">
            {settingsTabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              const isFocused = !isMouseMode && navZone === 'tabs' && focusedIdx === idx;
              const keyHint = getC64KeyHint(idx);
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm font-semibold transition-colors ${FOCUS_RING} ${
                      theme.effects.steppedBorders ? '' : 'rounded-theme-lg'
                    } ${
                      isActive
                        ? 'bg-theme-primary-container text-theme-text'
                        : 'text-theme-text-muted hover:bg-theme-surface hover:text-theme-text'
                    } ${isFocused ? 'outline-solid outline-2 outline-offset-2 outline-theme-primary' : ''}`}
                  >
                    <Icon icon={TAB_ICONS[tab.id] ?? FolderCog} />
                    <span className="min-w-0 flex-1 truncate">{getTabLabel(tab)}</span>
                    {keyHint && (
                      <kbd className="font-mono text-xs">{keyHint}</kbd>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          className={`relative flex flex-1 flex-col overflow-hidden shadow-2xl theme-panel ${
            theme.effects.steppedBorders ? 'stepped-border' : 'rounded-theme-xl border border-theme-outline-variant'
          } bg-theme-surface/15 ${
            isFullscreenLayout ? 'min-w-0' : ''
          }`}
        >
          {theme.id === 'arcade-void' && (
            <div className="absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-transparent via-theme-primary/50 to-transparent" />
          )}

          <div className={`flex-1 overflow-y-auto ${isFullscreenLayout ? 'p-10 xl:p-12 2xl:p-14' : 'p-8'}`}>
            {activeTab === 'appearance' && (
              <AppearanceSettingsTab draft={draft} setField={setField} onSaved={showSavedNotice} {...contentNavProps} />
            )}
            {activeTab === 'display' && (
              <DisplaySettingsTab draft={draft} setField={setField} {...contentNavProps} />
            )}
            {activeTab === 'media' && (
              <MediaSettingsTab draft={draft} setField={setField} {...contentNavProps} />
            )}
            {activeTab === 'content' && (
              <ContentSettingsTab draft={draft} setField={setField} {...contentNavProps} />
            )}
            {activeTab === 'platforms' && selectedPlatformId && (
              <PlatformsSettingsTab
                draft={draft}
                setField={setField}
                importedPlatformIds={importedPlatformIds}
                selectedPlatformId={selectedPlatformId}
                onSelectPlatform={setChosenPlatformId}
                onBrowseDirectory={browseDirectory}
                onBrowseFile={browseFile}
                onBrowseRetroArchCore={browseRetroArchCore}
                onRequestReimport={requestPlatformReimport ? openReimportConfirm : undefined}
                {...contentNavProps}
              />
            )}
            {activeTab === 'maintenance' && <MaintenanceSettingsTab />}
            {activeTab === 'about' && (
              <AboutSettingsTab onOpenTigerHeli={onOpenTigerHeli} {...contentNavProps} />
            )}
          </div>
        </div>
      </div>
      {reimportConfirm && (
        <ReimportConfirmDialog
          platformName={PLATFORM_PROFILES[reimportConfirm].displayName}
          choice={reimportChoice}
          onChoiceChange={setReimportChoice}
          onCancel={cancelReimport}
          onConfirm={confirmReimport}
        />
      )}
    </div>
  );
}

