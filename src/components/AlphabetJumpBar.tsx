"use client";

import { useTranslation } from '../i18n/I18nContext';
import { LETTER_JUMP_LETTERS } from '../lib/library-navigation';
import { FOCUS_RING } from './ui/Button';

interface AlphabetJumpBarProps {
  onLetterSelect: (letter: string) => void;
  /** The letter of the last Letter jump. */
  activeLetter?: string;
}

/**
 * The A–Z bar. A Letter jump is navigation, not a Filter: it scrolls the
 * Library to the first game with that letter (see GLOSSARY.md).
 */
export function AlphabetJumpBar({ onLetterSelect, activeLetter }: AlphabetJumpBarProps) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('library.letterJump')}
      className="alphabet-jump-bar fixed left-0 top-16 bottom-0 z-40 flex w-8 flex-col items-center justify-start gap-1 overflow-y-auto border-r border-[var(--theme-outline-variant)] bg-[var(--theme-background)] py-4 custom-scrollbar-hidden"
    >
      {LETTER_JUMP_LETTERS.map((letter) => (
        <button
          key={letter}
          type="button"
          aria-current={activeLetter === letter ? 'location' : undefined}
          onClick={() => onLetterSelect(letter)}
          className={`w-full py-1 text-center font-mono text-[10px] font-bold transition-colors sm:text-xs hover:bg-[var(--theme-primary-container)] hover:text-[var(--theme-text)] ${FOCUS_RING} ${
            activeLetter === letter ? 'text-[var(--theme-primary)]' : 'text-[var(--theme-text-muted)]'
          }`}
        >
          {letter}
        </button>
      ))}
    </nav>
  );
}
