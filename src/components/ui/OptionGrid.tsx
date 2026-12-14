"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { useGamepad } from '../../hooks/useGamepad';
import { FOCUS_RING } from './Button';
import { Icon } from './Icon';

export interface Option<T> {
  label: string;
  value: T;
}

interface OptionGridProps<T> {
  options: Option<T>[];
  selected?: T;
  onPick: (value: T) => void;
  /** Extra classes for the grid, for example its columns. */
  className?: string;
}

type Move = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

const KEY_MOVES: Record<string, Move> = {
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
};

/**
 * A grid of options to pick one from, for use inside a Dialog (so it receives
 * the controller while the Dialog is open). Arrow keys and the D-pad move
 * through the grid as it is laid out, Enter, A or a click picks. Focus follows
 * the highlighted option, so keyboard, controller and Tab agree.
 */
export function OptionGrid<T>({ options, selected, onPick, className = '' }: OptionGridProps<T>) {
  const [activeIndex, setActiveIndex] = useState(() => Math.max(options.findIndex((option) => option.value === selected), 0));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const last = options.length - 1;

  useEffect(() => {
    buttons.current[activeIndex]?.focus();
  }, [activeIndex]);

  /** Columns as laid out right now: the grid narrows with the window. */
  const columns = () => {
    const firstTop = buttons.current[0]?.offsetTop;
    return Math.max(buttons.current.filter((button) => button?.offsetTop === firstTop).length, 1);
  };

  const move = (direction: Move) => {
    const step = direction === 'LEFT' || direction === 'RIGHT' ? 1 : columns();
    const delta = direction === 'LEFT' || direction === 'UP' ? -step : step;
    setActiveIndex((current) => Math.min(Math.max(current + delta, 0), last));
  };

  const pickActive = () => {
    const option = options[activeIndex];
    if (option) onPick(option.value);
  };

  useGamepad({
    onButtonDown: (button) => {
      if (button === 'A') pickActive();
      if (button === 'LEFT' || button === 'RIGHT' || button === 'UP' || button === 'DOWN') move(button);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = KEY_MOVES[event.key];
    if (direction) {
      event.preventDefault();
      move(direction);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      pickActive();
    }
  };

  return (
    <div className={`grid gap-2 ${className}`} onKeyDown={handleKeyDown}>
      {options.map((option, index) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.label}
            ref={(element) => { buttons.current[index] = element; }}
            type="button"
            aria-pressed={isSelected}
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => onPick(option.value)}
            onFocus={() => setActiveIndex(index)}
            className={`flex items-center gap-2 rounded-[var(--theme-radius-md)] border px-3 py-2 text-left text-sm font-bold leading-tight text-[var(--theme-text)] transition-colors ${FOCUS_RING} hover:bg-[var(--theme-primary-container)] ${
              isSelected
                ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-container)]'
                : 'border-[var(--theme-outline)] bg-[var(--theme-surface)]'
            }`}
          >
            <span className="min-w-0 flex-1">{option.label}</span>
            {isSelected ? <Icon icon={Check} size="sm" /> : null}
          </button>
        );
      })}
    </div>
  );
}
