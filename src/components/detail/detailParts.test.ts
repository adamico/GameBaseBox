import { describe, expect, it } from 'vitest';
import { formatGameGenre, getGameFacts } from './detailParts';
import { mockGames } from '../../data/mockGames';
import en from '../../i18n/locales/en.json';
import type { Game } from '../../types/game';

// Resolves keys against the English locale, like the app does without a translation.
const t = (key: string) =>
  key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], en) as string ?? key;

const fullGame: Game = {
  ...mockGames[0],
  vPalNtsc: 'PAL / NTSC',
  vLength: '202',
  versionBy: 'Remember',
  vTrainers: '3',
  vLoadingScreen: true,
  vHighScoreSaver: false,
  vIncludedDocs: true,
  vTrueDriveEmu: false,
};

describe('getGameFacts', () => {
  it('lists the facts every Theme shows, in one order, with formatted values', () => {
    expect(getGameFacts(fullGame, t)).toEqual([
      { key: 'palNtsc', label: 'PAL/NTSC', value: 'PAL / NTSC' },
      { key: 'size', label: 'Size', value: '202 Blocks' },
      { key: 'versionBy', label: 'Version by', value: 'Remember' },
      { key: 'trainers', label: 'Trainers', value: '3' },
      { key: 'loadingScreen', label: 'Loading screen', value: 'Yes', flag: true },
      { key: 'highScoreSaver', label: 'High score saver', value: 'No', flag: false },
      { key: 'includedDocs', label: 'Included docs', value: 'Yes', flag: true },
      { key: 'trueDriveEmulation', label: 'True drive emulation', value: 'No', flag: false },
    ]);
  });

  it('drops facts the database does not know', () => {
    const sparse: Game = {
      ...fullGame,
      vPalNtsc: null,
      isPal: false,
      isNtsc: false,
      vLength: '  ',
      versionBy: null,
      vTrainers: undefined,
      vLoadingScreen: null,
      vHighScoreSaver: undefined,
      vIncludedDocs: true,
      vTrueDriveEmu: null,
    };
    expect(getGameFacts(sparse, t).map((fact) => fact.key)).toEqual(['includedDocs']);
  });

  it('derives PAL/NTSC from the region flags when no stored value exists', () => {
    const game: Game = { ...fullGame, vPalNtsc: null, isPal: true, isNtsc: false };
    expect(getGameFacts(game, t)[0]).toEqual({ key: 'palNtsc', label: 'PAL/NTSC', value: 'PAL' });
  });

  it('never shows a raw region code from the browser-mode mock data', () => {
    for (const game of mockGames) {
      const palNtsc = getGameFacts(game, t).find((fact) => fact.key === 'palNtsc');
      expect(palNtsc?.value ?? '').not.toMatch(/^\d$/);
    }
  });
});

describe('formatGameGenre', () => {
  it('joins parent and sub-genre, and skips missing parts', () => {
    expect(formatGameGenre({ ...fullGame, parentGenre: 'Action', subGenre: 'Run and Gun' })).toBe('Action / Run and Gun');
    expect(formatGameGenre({ ...fullGame, parentGenre: 'Action', subGenre: '' })).toBe('Action');
    expect(formatGameGenre({ ...fullGame, parentGenre: '', subGenre: '' })).toBeNull();
  });
});
