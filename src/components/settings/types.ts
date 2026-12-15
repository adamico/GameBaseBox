import type { Settings } from '../../contexts/SettingsContext';
import { SUPPORTED_PLATFORMS } from '../../lib/platform-capabilities';
import type { PlatformId } from '../../types/platform';

export type SettingsTabId =
  | 'appearance'
  | 'display'
  | 'media'
  | 'content'
  | 'platforms'
  | 'maintenance'
  | 'about';

/** A Settings category. Its label is the `settings.<id>` translation. */
export interface SettingsTabOption {
  id: SettingsTabId;
}

/** The imported Platforms, in menu order. */
export function getImportedPlatformIds(settings: Pick<Settings, 'platformSettings'>): PlatformId[] {
  return SUPPORTED_PLATFORMS
    .filter((platform) => settings.platformSettings[platform.id]?.library.importStatus === 'imported')
    .map((platform) => platform.id);
}

export function getSettingsTabs(settings: Pick<Settings, 'platformSettings'>): SettingsTabOption[] {
  const hasImportedPlatform = getImportedPlatformIds(settings).length > 0;
  const ids: SettingsTabId[] = [
    'appearance',
    'display',
    'media',
    'content',
    ...(hasImportedPlatform ? ['platforms' as const] : []),
    'about',
  ];
  return ids.map((id) => ({ id }));
}

export type EditableSettings = Pick<
  Settings,
  | 'emulatorPath'
  | 'hideAdultContent'
  | 'retroarchPath'
  | 'retroarchCorePath'
  | 'preferredEmulator'
  | 'imageAnimation'
  | 'imageCycling'
  | 'isFullscreen'
  | 'fullscreenDensity'
  | 'displayResolution'
  | 'menuSoundEffects'
  | 'uiSoundSet'
  | 'c64RasterLines'
  | 'bigBoxAnimateVertical'
  | 'showLaunchSplash'
  | 'activePlatformId'
  | 'platformSettings'
  | 'language'
  | 'amigaDownloadTarget'
  | 'c64Emulation'
  | 'vic20Emulation'
>;

export function getEditableSettings(settings: Settings): EditableSettings {
  return {
    c64Emulation: settings.c64Emulation,
    vic20Emulation: settings.vic20Emulation,
    emulatorPath: settings.emulatorPath,
    hideAdultContent: settings.hideAdultContent,
    retroarchPath: settings.retroarchPath,
    retroarchCorePath: settings.retroarchCorePath,
    preferredEmulator: settings.preferredEmulator,
    imageAnimation: settings.imageAnimation,
    imageCycling: settings.imageCycling,
    isFullscreen: settings.isFullscreen,
    fullscreenDensity: settings.fullscreenDensity,
    displayResolution: settings.displayResolution,
    menuSoundEffects: settings.menuSoundEffects,
    uiSoundSet: settings.uiSoundSet === 'synthesized' ? 'synthesized' : 'original',
    c64RasterLines: settings.c64RasterLines ?? true,
    bigBoxAnimateVertical: settings.bigBoxAnimateVertical,
    showLaunchSplash: settings.showLaunchSplash,
    activePlatformId: settings.activePlatformId,
    platformSettings: settings.platformSettings,
    language: settings.language || 'system',
    amigaDownloadTarget: settings.amigaDownloadTarget ?? 'extras',
  };
}

export interface ContentNavProps {
  /** Makes the control at this index the Focus when it takes real focus. */
  onControlFocus: (index: number) => void;
  isFocused: (index: number) => boolean;
}
