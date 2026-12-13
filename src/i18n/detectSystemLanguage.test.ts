import { describe, it, expect, afterEach, vi } from 'vitest';
import { detectSystemLanguage } from './I18nContext';

function mockNavigator(languages: readonly string[] | undefined, language: string) {
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages as readonly string[]);
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(language);
}

describe('detectSystemLanguage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps English when it is the first preference (en-US, fr)', () => {
    mockNavigator(['en-US', 'fr'], 'en-US');
    expect(detectSystemLanguage()).toBe('en');
  });

  it('picks French when it is the first preference (fr-FR, en)', () => {
    mockNavigator(['fr-FR', 'en'], 'fr-FR');
    expect(detectSystemLanguage()).toBe('fr');
  });

  it('keeps English with full locale tags (en-US, fr-FR)', () => {
    mockNavigator(['en-US', 'fr-FR'], 'en-US');
    expect(detectSystemLanguage()).toBe('en');
  });

  it('picks French with full locale tags (fr-FR, en-US)', () => {
    mockNavigator(['fr-FR', 'en-US'], 'fr-FR');
    expect(detectSystemLanguage()).toBe('fr');
  });

  it('skips unsupported entries and takes the next supported one', () => {
    mockNavigator(['xx-YY', 'de-AT', 'en'], 'xx-YY');
    expect(detectSystemLanguage()).toBe('de');
  });

  it('skips unsupported entries before English', () => {
    mockNavigator(['xx-YY', 'en-GB', 'fr'], 'xx-YY');
    expect(detectSystemLanguage()).toBe('en');
  });

  it('maps Chinese variants', () => {
    mockNavigator(['zh-HK', 'en'], 'zh-HK');
    expect(detectSystemLanguage()).toBe('zh-TW');
  });

  it('falls back to the default language when nothing is supported', () => {
    mockNavigator(['xx-YY', 'qq'], 'xx-YY');
    expect(detectSystemLanguage()).toBe('en');
  });

  it('uses navigator.language when navigator.languages is empty', () => {
    mockNavigator([], 'it-IT');
    expect(detectSystemLanguage()).toBe('it');
  });

  it('uses navigator.language when navigator.languages is missing', () => {
    mockNavigator(undefined, 'es-MX');
    expect(detectSystemLanguage()).toBe('es');
  });
});
