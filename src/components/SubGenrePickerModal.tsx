"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useGamepad } from '../hooks/useGamepad';
import { useTranslation } from '../i18n';
import { Dialog } from './ui/Dialog';
import { FOCUS_RING } from './ui/Button';

interface SubGenrePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGamepadInput?: () => void;
  onSelect: (subGenre: string) => void;
  selectedSubGenre?: string;
  subGenres: string[];
  title?: string;
}

const GRID_COLUMNS = 4;

type Move = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

const KEY_MOVES: Record<string, Move> = {
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
};

function SubGenreGrid({
  onClose,
  onGamepadInput,
  onSelect,
  selectedSubGenre,
  subGenres,
}: Omit<SubGenrePickerModalProps, 'isOpen' | 'title'>) {
  const [activeIndex, setActiveIndex] = useState(() => Math.max(selectedSubGenre ? subGenres.indexOf(selectedSubGenre) : 0, 0));
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const last = subGenres.length - 1;

  // Focus follows the highlighted option, so keyboard, controller and Tab agree.
  useEffect(() => {
    options.current[activeIndex]?.focus();
  }, [activeIndex]);

  const move = (direction: Move) => {
    setActiveIndex((current) => {
      if (direction === 'LEFT') return Math.max(current - 1, 0);
      if (direction === 'RIGHT') return Math.min(current + 1, last);
      if (direction === 'UP') return Math.max(current - GRID_COLUMNS, 0);
      return Math.min(current + GRID_COLUMNS, last);
    });
  };

  const pick = () => {
    const subGenre = subGenres[activeIndex];
    if (subGenre) onSelect(subGenre);
  };

  useGamepad({
    onButtonDown: (button) => {
      onGamepadInput?.();
      if (button === 'A') pick();
      const direction = button.replace('DPAD_', '');
      if (direction in { LEFT: 1, RIGHT: 1, UP: 1, DOWN: 1 }) move(direction as Move);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      pick();
    } else if (KEY_MOVES[event.key]) {
      event.preventDefault();
      move(KEY_MOVES[event.key]);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4" onKeyDown={handleKeyDown}>
      {subGenres.map((subGenre, index) => {
        const isSelected = selectedSubGenre === subGenre;
        return (
          <button
            key={subGenre}
            ref={(element) => { options.current[index] = element; }}
            type="button"
            aria-pressed={isSelected}
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => onSelect(subGenre)}
            onFocus={() => setActiveIndex(index)}
            className={`rounded-theme border px-4 py-3 text-left text-sm font-bold transition-colors ${FOCUS_RING} focus-visible:bg-[var(--theme-primary-container)] ${
              isSelected
                ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-container)] text-[var(--theme-text)]'
                : 'border-[var(--theme-outline)] bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
            }`}
          >
            {subGenre}
          </button>
        );
      })}
    </div>
  );
}

export function SubGenrePickerModal({ isOpen, title, ...gridProps }: SubGenrePickerModalProps) {
  const { t } = useTranslation();
  if (!isOpen) {
    return null;
  }
  return (
    <Dialog title={title || t('library.chooseSubGenre')} onClose={gridProps.onClose} className="max-w-[1100px]">
      <SubGenreGrid {...gridProps} />
    </Dialog>
  );
}
