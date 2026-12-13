import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { installFakeGamepad, press, runFrame } from '../test/fake-gamepad';
import { createDefaultPlatformSettingsMap } from '../lib/platform-capabilities';
import type { Settings } from '../contexts/SettingsContext';
import { SettingsView } from './SettingsModal';
import { FOCUS_RING_SHOWN } from './ui/Button';
import { PlatformReimportProvider } from '../contexts/PlatformReimportContext';

const updateSettings = vi.fn();
const setTheme = vi.fn();

const mockTheme = {
  id: 'arcade-void',
  displayName: 'Arcade Void & Neon Acrylic',
  colors: {
    primary: '#8aebff',
    primaryContainer: '#0e3038',
    secondary: '#a855f7',
    tertiary: '#eab308',
    surface: '#141A21',
    background: '#0a0c10',
    outline: '#1f2937',
    outlineVariant: '#374151',
    text: '#ffffff',
    textMuted: '#9ca3af',
  },
  typography: {
    sans: '"Manrope", "Inter", sans-serif',
    mono: '"Space Grotesk", monospace',
  },
  borderRadius: {
    sm: '0.125rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
  },
  effects: {
    scanlines: false,
    outerBorder: false,
    ambientGlow: true,
    steppedBorders: false,
    blinkingCursor: false,
    glassmorphism: true,
  },
};

const c64Theme = {
  id: 'c64-edition',
  displayName: 'C64 Edition',
  colors: {
    primary: '#c0c1ff',
    primaryContainer: '#352879',
    secondary: '#7074c1',
    tertiary: '#e0a060',
    surface: '#131313',
    background: '#131313',
    outline: '#7074c1',
    outlineVariant: '#352879',
    text: '#c0c1ff',
    textMuted: '#7074c1',
  },
  typography: {
    sans: '"Space Mono", monospace',
    mono: '"Space Mono", monospace',
  },
  borderRadius: {
    sm: '0px',
    md: '0px',
    lg: '0px',
    xl: '0px',
  },
  effects: {
    scanlines: false,
    outerBorder: true,
    ambientGlow: false,
    steppedBorders: true,
    blinkingCursor: true,
  },
};

const cyberpunkTheme = {
  ...mockTheme,
  id: 'cyberpunk-crt',
  displayName: 'Cyberpunk CRT',
};

let currentTheme: typeof mockTheme | typeof c64Theme = mockTheme;

vi.mock('../contexts/ThemeContext', () => ({
  useTheme: () => ({
    theme: currentTheme,
    setTheme,
    availableThemes: [mockTheme, cyberpunkTheme, c64Theme],
  }),
}));

vi.mock('../contexts/SettingsContext', () => ({
  useSettings: () => ({
    settings: currentSettings,
    updateSettings,
  }),
}));

beforeAll(installFakeGamepad);
beforeEach(() => runFrame());

vi.mock('../lib/ui-sound-effects', () => ({
  playUiSoundEffect: vi.fn(),
}));

function makeSettings(
  activePlatformId: Settings['activePlatformId'],
  importedPlatformIds: Settings['activePlatformId'][] = ['c64'],
): Settings {
  const platformSettings = createDefaultPlatformSettingsMap();
  platformSettings.c64.folders.gamesPath = 'D:/GB64/Games';
  platformSettings.c64.folders.screenshotsPath = 'D:/GB64/Screenshots';
  platformSettings.c64.folders.musicPath = 'D:/GB64/C64Music';
  platformSettings.c64.folders.photosPath = 'D:/GB64/Photos';
  platformSettings.c64.folders.extrasPath = 'D:/GB64/Extras';
  platformSettings.c64.emulator.executablePaths['vice-c64'] = 'C:/VICE/x64sc.exe';
  platformSettings.c64.emulator.executablePaths['retroarch-c64'] = 'C:/RetroArch/retroarch.exe';
  platformSettings.c64.emulator.corePaths['retroarch-c64'] = 'C:/RetroArch/cores/vice_x64sc_libretro.dll';
  platformSettings.atari800.folders.gamesPath = 'E:/Atari/Games';
  platformSettings.atari800.folders.screenshotsPath = 'E:/Atari/Screenshots';
  platformSettings.atari800.folders.musicPath = 'E:/Atari/Music';
  platformSettings.atari800.folders.photosPath = 'E:/Atari/Photos';
  platformSettings.atari800.folders.extrasPath = 'E:/Atari/Extras';
  platformSettings.atari800.emulator.executablePaths['retroarch-atari800'] = 'C:/RetroArch/retroarch.exe';
  platformSettings.atari800.emulator.corePaths['retroarch-atari800'] = 'C:/RetroArch/cores/atari800_libretro.dll';
  platformSettings.atari800.emulator.executablePaths['altirra-atari800'] = 'C:/Altirra/Altirra64.exe';
  platformSettings.atari2600.folders.gamesPath = 'F:/Atari2600/Games';
  platformSettings.atari2600.folders.screenshotsPath = 'F:/Atari2600/Screenshots';
  platformSettings.atari2600.folders.extrasPath = 'F:/Atari2600/Extras';
  platformSettings.atari2600.emulator.executablePaths['retroarch-atari2600'] = 'C:/RetroArch/retroarch.exe';
  platformSettings.atari2600.emulator.corePaths['retroarch-atari2600'] = 'C:/RetroArch/cores/stella_libretro.dll';
  platformSettings.bbcmicro.folders.gamesPath = 'G:/BBC/Games';
  platformSettings.bbcmicro.folders.screenshotsPath = 'G:/BBC/Screenshots';
  platformSettings.bbcmicro.folders.musicPath = 'G:/BBC/Music';
  platformSettings.bbcmicro.folders.extrasPath = 'G:/BBC/Extras';
  platformSettings.bbcmicro.emulator.executablePaths['retroarch-bbcmicro'] = 'C:/RetroArch/retroarch.exe';
  platformSettings.bbcmicro.emulator.corePaths['retroarch-bbcmicro'] = 'C:/RetroArch/cores/beetle_bbc_libretro.dll';
  platformSettings.bbcmicro.emulator.executablePaths['beebem-bbcmicro'] = 'C:/BeebEm/BeebEm.exe';
  platformSettings.amiga.folders.gamesPath = 'H:/Amiga/Games';
  platformSettings.amiga.folders.screenshotsPath = 'H:/Amiga/Screenshots';
  platformSettings.amiga.folders.musicPath = 'H:/Amiga/Music';
  platformSettings.amiga.folders.extrasPath = 'H:/Amiga/Extras';
  platformSettings.amiga.emulator.executablePaths['retroarch-amiga'] = 'C:/RetroArch/retroarch.exe';
  platformSettings.amiga.emulator.corePaths['retroarch-amiga'] = 'C:/RetroArch/cores/puae_libretro.dll';
  platformSettings.amiga.emulator.executablePaths['winuae-amiga'] = 'C:/WinUAE/WinUAE.exe';
  importedPlatformIds.forEach((platformId) => {
    platformSettings[platformId].library.importStatus = 'imported';
  });

  return {
    screenshotsPath: '',
    soundsPath: '',
    musicianPhotosPath: '',
    romsPath: '',
    emulatorPath: '',
    extrasPath: '',
    hideAdultContent: false,
    recentlyPlayedIds: [],
    retroarchPath: '',
    retroarchCorePath: '',
    preferredEmulator: 'vice',
    imageAnimation: 'none',
    imageCycling: true,
    lastSelectedGameId: null,
    lastFocusedIndex: 0,
    lastViewMode: 'grid',
    isFullscreen: false,
    fullscreenDensity: 'auto',
    displayResolution: 'default',
    windowWidth: 1200,
    windowHeight: 800,
    menuSoundEffects: false,
    c64RasterLines: true,
    themeId: 'arcade-void',
    language: 'system',
    bigBoxAnimateVertical: true,
    confirmFullscreenExit: true,
    lastBigBoxRailId: null,
    lastBigBoxGameId: null,
    activePlatformId,
    lastUsedPlatformId: activePlatformId,
    platformSettings,
  };
}

let currentSettings = makeSettings('c64');

function renderSettings(onBack = vi.fn()) {
  render(<SettingsView onBack={onBack} />);
  return onBack;
}

/** Key presses go to whatever has real focus, as in the app. */
function pressKey(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

function openSettingsTab(label: string) {
  renderSettings();
  fireEvent.click(screen.getByText(label));
}

/** Shows one imported Platform's paths in the Platforms category. */
function showPlatform(name: string) {
  if (!screen.queryByRole('list', { name: 'Imported platforms' })) fireEvent.click(screen.getByText('Platforms'));
  fireEvent.click(screen.getByRole('button', { name }));
}

function openPlatform(name: string) {
  renderSettings();
  showPlatform(name);
}

describe('SettingsView platform emulator settings', () => {
  test('switches the sound set and includes it when saving settings', () => {
    currentSettings = makeSettings('c64', ['c64']);
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /Sound set: Original samples/i }));
    expect(screen.getByRole('button', { name: /Sound set: Synthesized retro/i })).toBeTruthy();
    pressKey('Escape');
    expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({ uiSoundSet: 'synthesized' }));
  });
  beforeEach(() => {
    updateSettings.mockClear();
    setTheme.mockClear();
    currentTheme = mockTheme;
  });

  test('selects and persists a built-in theme from Appearance settings', () => {
    renderSettings();

    const cyberpunkThemeButton = screen.getByRole('button', { name: 'Cyberpunk CRT' });
    fireEvent.click(cyberpunkThemeButton);

    expect(setTheme).toHaveBeenCalledWith('cyberpunk-crt');
  });

  test('shows the focus ring after key input and keeps it when the pointer moves (ADR 0001)', () => {
    renderSettings();
    const firstCategory = screen.getByRole('button', { name: /Theme & UI/ });

    pressKey('ArrowDown');
    pressKey('ArrowUp');
    expect(firstCategory.className).toContain(FOCUS_RING_SHOWN);

    fireEvent.mouseMove(window, { clientX: 10, clientY: 10 });
    fireEvent.mouseMove(window, { clientX: 200, clientY: 200 });
    fireEvent.wheel(window);
    expect(firstCategory.className).toContain(FOCUS_RING_SHOWN);
  });

  test('is a Dialog that closes on Esc, the Close button and controller B', () => {
    const onBack = renderSettings();
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeTruthy();

    pressKey('Escape');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    press('B');
    expect(onBack).toHaveBeenCalledTimes(3);
  });

  test('closes on a click outside', () => {
    const onBack = renderSettings();
    fireEvent.mouseDown(screen.getByTestId('dialog-backdrop'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('keeps Tab inside the Dialog', () => {
    renderSettings();
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    const close = screen.getByRole('button', { name: 'Close' });
    close.focus();
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  test('has a single Platforms category however many Platforms are imported', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800', 'atari2600']);

    renderSettings();

    const menu = screen.getByRole('navigation', { name: /categories/i });
    const platformEntries = within(menu).getAllByRole('button').filter((b) => /platform/i.test(b.textContent ?? ''));
    expect(platformEntries.map((b) => b.textContent)).toEqual(['Platforms']);
  });

  test('lists only the imported Platforms in the Platforms category', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800']);

    openSettingsTab('Platforms');

    const list = screen.getByRole('list', { name: 'Imported platforms' });
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual(['Commodore 64', 'Atari 800']);
  });

  test('opens on the active Platform and switches to another imported Platform', () => {
    currentSettings = makeSettings('atari800', ['c64', 'atari800']);

    openSettingsTab('Platforms');
    expect(screen.getByRole('button', { name: 'Atari 800', pressed: true })).toBeTruthy();
    expect(screen.getByDisplayValue('E:/Atari/Games')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Commodore 64' }));
    expect(screen.getByRole('button', { name: 'Commodore 64', pressed: true })).toBeTruthy();
    expect(screen.getByDisplayValue('D:/GB64/Games')).toBeTruthy();
    expect(screen.queryByText('Altirra Executable (Altirra64.exe)')).toBeNull();
  });

  test('keeps C64 paths editable while Atari 800 is active', () => {
    currentSettings = makeSettings('atari800', ['c64', 'atari800']);

    openPlatform('Commodore 64');

    expect(screen.getByDisplayValue('D:/GB64/Games')).toBeTruthy();
    expect(screen.queryByText('Altirra Executable (Altirra64.exe)')).toBeNull();
  });

  test('saves global C64 overrides without replacing per-game choices', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentSettings.c64Emulation = { global: {}, games: { '2813': { region: 'pal' } } };
    openPlatform('Commodore 64');
    fireEvent.change(screen.getByLabelText('Region'), { target: { value: 'ntsc' } });
    expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({ c64Emulation: {
      global: { region: 'ntsc' }, games: { '2813': { region: 'pal' } },
    } }));
  });

  test('gamepad selection changes a focused C64 override', () => {
    currentSettings = makeSettings('c64', ['c64']);
    openPlatform('Commodore 64');
    fireEvent.focus(screen.getByLabelText('Region'));
    press('A');
    expect((screen.getByLabelText('Region') as HTMLSelectElement).value).toBe('pal');
  });

  test('shows Atari 800 path controls only from the imported Atari 800 tab', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800']);

    openPlatform('Atari 800');

    expect(screen.getByDisplayValue('E:/Atari/Games')).toBeTruthy();
    expect(screen.getByText('Default Desktop Emulator')).toBeTruthy();
    expect(screen.getByText('RetroArch')).toBeTruthy();
    expect(screen.getByText('Altirra')).toBeTruthy();
    expect(screen.getByText('RetroArch Atari800 Core')).toBeTruthy();
    expect(screen.getByText('Altirra Executable (Altirra64.exe)')).toBeTruthy();
  });

  test('shows Atari 2600 path controls and RetroArch settings from the imported Atari 2600 tab', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari2600']);

    openPlatform('Atari 2600');

    expect(screen.getByDisplayValue('F:/Atari2600/Games')).toBeTruthy();
    expect(screen.getByDisplayValue('F:/Atari2600/Screenshots')).toBeTruthy();
    expect(screen.getByDisplayValue('F:/Atari2600/Extras')).toBeTruthy();
    expect(screen.getByText('RetroArch Executable (retroarch.exe)')).toBeTruthy();
    expect(screen.getByText('RetroArch Atari 2600 Core')).toBeTruthy();
    expect(screen.queryByText('Altirra Executable (Altirra64.exe)')).toBeNull();
  });

  test('shows BBC Micro folders with RetroArch and BeebEm settings from the imported BBC tab', () => {
    currentSettings = makeSettings('c64', ['c64', 'bbcmicro']);

    openPlatform('Acorn BBC Micro');

    expect(screen.getByDisplayValue('G:/BBC/Games')).toBeTruthy();
    expect(screen.getByDisplayValue('G:/BBC/Screenshots')).toBeTruthy();
    expect(screen.getByDisplayValue('G:/BBC/Music')).toBeTruthy();
    expect(screen.getByDisplayValue('G:/BBC/Extras')).toBeTruthy();
    expect(screen.queryByText('Photos folder')).toBeNull();
    expect(screen.getByText('Default Desktop Emulator')).toBeTruthy();
    expect(screen.getByText('RetroArch')).toBeTruthy();
    expect(screen.getByText('BeebEm')).toBeTruthy();
    expect(screen.getByText('RetroArch BBC Micro Core')).toBeTruthy();
    expect(screen.getByText('BeebEm Executable')).toBeTruthy();
  });

  test('shows Amiga folders with RetroArch and UAE settings from the imported Amiga tab', () => {
    currentSettings = makeSettings('c64', ['c64', 'amiga']);

    openPlatform('Commodore Amiga');

    expect(screen.getByDisplayValue('H:/Amiga/Games')).toBeTruthy();
    expect(screen.getByDisplayValue('H:/Amiga/Screenshots')).toBeTruthy();
    expect(screen.getByDisplayValue('H:/Amiga/Music')).toBeTruthy();
    expect(screen.getByDisplayValue('H:/Amiga/Extras')).toBeTruthy();
    expect(screen.queryByText('Photos folder')).toBeNull();
    expect(screen.getByText('Default Desktop Emulator')).toBeTruthy();
    expect(screen.getByText('RetroArch')).toBeTruthy();
    expect(screen.getByText('WinUAE / UAE')).toBeTruthy();
    expect(screen.getByText('RetroArch Amiga Core')).toBeTruthy();
    expect(screen.getByText('WinUAE / UAE Executable')).toBeTruthy();
  });

  test('explains the Browse buttons with a Tooltip, not a native title', () => {
    currentSettings = makeSettings('c64', ['c64']);
    openPlatform('Commodore 64');
    const browse = screen.getAllByRole('button', { name: /^Browse/ })[0];
    expect(browse.hasAttribute('title')).toBe(false);
    expect(browse.getAttribute('aria-describedby')).toBeTruthy();
  });

  test('does not show scraped media in platform paths', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800']);

    openPlatform('Commodore 64');

    expect(screen.queryByText('Scraped Media Folder')).toBeNull();
    expect(screen.queryByDisplayValue('/media/scraped')).toBeNull();
  });

  test('saves edited platform paths without overwriting another platform', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800']);

    renderSettings();

    showPlatform('Commodore 64');
    fireEvent.change(screen.getByDisplayValue('D:/GB64/Games'), {
      target: { value: 'D:/NewGB64/Games' },
    });

    showPlatform('Atari 800');
    fireEvent.change(screen.getByDisplayValue('E:/Atari/Games'), {
      target: { value: 'E:/NewAtari/Games' },
    });


    expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({
      platformSettings: expect.objectContaining({
        c64: expect.objectContaining({
          folders: expect.objectContaining({
            gamesPath: 'D:/NewGB64/Games',
            extrasPath: 'D:/GB64/Extras',
          }),
        }),
        atari800: expect.objectContaining({
          folders: expect.objectContaining({
            gamesPath: 'E:/NewAtari/Games',
            extrasPath: 'E:/Atari/Extras',
          }),
        }),
      }),
    }));
  });

  test('renders themed classes and key hints in C64 theme', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = c64Theme;

    renderSettings();

    // Check F-key hints are present on the category labels
    expect(screen.getByRole('button', { name: /Theme & UI/ }).textContent).toContain('F1');
    expect(screen.getByRole('button', { name: /Display & Video/ }).textContent).toContain('F3');
    expect(screen.getByRole('button', { name: /Media & Gallery/ }).textContent).toContain('F5');
    expect(screen.getByRole('button', { name: /Content Filter/ }).textContent).toContain('F7');
  });

  test('does not show C64 key hints in other themes', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = mockTheme;

    renderSettings();

    // Check F-key hints are not present
    expect(screen.getByRole('button', { name: /Theme & UI/ }).textContent).not.toContain('F1');
  });

  test('C64 F-Keys switch tabs when c64 theme is active', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = c64Theme;

    renderSettings();

    // Initially active tab is appearance, press F3 to switch to display tab
    pressKey('F3');

    // Verify display tab content is shown
    expect(screen.getByText(/Fullscreen Mode/)).toBeTruthy();

    // Press F1 to switch back to appearance
    pressKey('F1');
    expect(screen.getByText(/Application Theme/)).toBeTruthy();

    // Press F5 to switch to media tab
    pressKey('F5');
    expect(screen.getByText(/Cycle Multiple Images/)).toBeTruthy();
  });

  test('F-Keys do not switch tabs when theme is not C64', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = mockTheme;

    renderSettings();

    // Press F3
    pressKey('F3');

    // Verify it remains on appearance tab and doesn't show Display tab content
    expect(screen.queryByText(/Fullscreen Mode/)).toBeNull();
    expect(screen.getByText(/Application Theme/)).toBeTruthy();
  });

  test('shows C64 raster lines toggle only when C64 Edition theme is active', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = c64Theme;

    renderSettings();

    expect(screen.getByText(/C64 Background Raster Lines/)).toBeTruthy();
  });

  test('hides C64 raster lines toggle when non-C64 Edition theme is active', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentTheme = mockTheme;

    renderSettings();

    expect(screen.queryByText(/C64 Background Raster Lines/)).toBeNull();
  });
});

describe('SettingsView platform reimport', () => {
  beforeEach(() => {
    updateSettings.mockClear();
    currentTheme = mockTheme;
  });

  function renderWithReimport(requestReimport = vi.fn()) {
    render(
      <PlatformReimportProvider value={requestReimport}>
        <SettingsView onBack={vi.fn()} />
      </PlatformReimportProvider>,
    );
    return requestReimport;
  }

  test('offers reimport only on an imported platform page and only where the shell supports it', () => {
    currentSettings = makeSettings('c64', ['c64']);
    currentSettings.platformSettings.c64.library.sourceMdbPath = 'D:/GB64/GBC_v19.mdb';

    openPlatform('Commodore 64');
    expect(screen.queryByTestId('platform-reimport-card')).toBeNull();
  });

  test('warns first, then saves pending edits and hands the platform to the import page', () => {
    currentSettings = makeSettings('c64', ['c64', 'atari800']);
    currentSettings.platformSettings.atari800.library.sourceMdbPath = 'E:/Atari/Atari 800 v12.mdb';
    const requestReimport = renderWithReimport();

    showPlatform('Atari 800');
    expect(screen.getByText('E:/Atari/Atari 800 v12.mdb')).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue('E:/Atari/Games'), { target: { value: 'E:/NewAtari/Games' } });

    fireEvent.click(screen.getByText('Reimport MDB…'));
    expect(screen.getByTestId('reimport-confirm-dialog')).toBeTruthy();
    expect(screen.getByText('Reimport Atari 800?')).toBeTruthy();
    expect(requestReimport).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Continue to Import'));

    expect(updateSettings).toHaveBeenCalledWith(expect.objectContaining({
      platformSettings: expect.objectContaining({
        atari800: expect.objectContaining({
          folders: expect.objectContaining({ gamesPath: 'E:/NewAtari/Games' }),
        }),
      }),
    }));
    expect(requestReimport).toHaveBeenCalledWith('atari800');
    expect(screen.queryByTestId('reimport-confirm-dialog')).toBeNull();
  });

  test('keyboard: Escape cancels the warning without leaving settings; arrows and Enter confirm', () => {
    currentSettings = makeSettings('c64', ['c64']);
    const requestReimport = renderWithReimport();
    showPlatform('Commodore 64');

    fireEvent.click(screen.getByText('Reimport MDB…'));
    pressKey('Escape');
    expect(screen.queryByTestId('reimport-confirm-dialog')).toBeNull();
    expect(updateSettings).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Reimport MDB…'));
    pressKey('Enter');
    expect(requestReimport).not.toHaveBeenCalled();
    expect(screen.queryByTestId('reimport-confirm-dialog')).toBeNull();

    fireEvent.click(screen.getByText('Reimport MDB…'));
    pressKey('ArrowRight');
    pressKey('Enter');
    expect(requestReimport).toHaveBeenCalledWith('c64');
  });

  test('the warning is a Dialog: controller B cancels it and Settings underneath ignores the controller', () => {
    currentSettings = makeSettings('c64', ['c64']);
    const onBack = vi.fn();
    const requestReimport = vi.fn();
    render(
      <PlatformReimportProvider value={requestReimport}>
        <SettingsView onBack={onBack} />
      </PlatformReimportProvider>,
    );
    showPlatform('Commodore 64');

    fireEvent.click(screen.getByText('Reimport MDB…'));
    expect(screen.getByRole('dialog', { name: 'Reimport Commodore 64?' })).toBeTruthy();
    press('B');
    expect(screen.queryByTestId('reimport-confirm-dialog')).toBeNull();
    expect(onBack).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Reimport MDB…'));
    press('RIGHT');
    press('A');
    expect(requestReimport).toHaveBeenCalledWith('c64');
    expect(onBack).not.toHaveBeenCalled();
  });
});
