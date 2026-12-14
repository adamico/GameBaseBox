"use client";

import type { ButtonHTMLAttributes, Ref } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'icon' | 'toggle' | 'destructive';
export type ControlSize = 'sm' | 'md';

/**
 * The one height scale shared by every control. Inputs and selects that sit
 * beside buttons use `controlHeight(size)` so a row of controls lines up.
 */
const HEIGHT: Record<ControlSize, string> = {
  sm: 'h-8',
  md: 'h-10',
};

const SQUARE: Record<ControlSize, string> = {
  sm: 'w-8',
  md: 'w-10',
};

const PADDING: Record<ControlSize, string> = {
  sm: 'px-3 text-xs',
  md: 'px-4 text-sm',
};

export function controlHeight(size: ControlSize = 'md') {
  return HEIGHT[size];
}

/**
 * Focus ring for any control: shown only for keyboard or controller focus.
 * Uses `outline-solid` because Tailwind v4 drops the ring when `outline-none`
 * is combined with `focus-visible:outline`.
 */
export const FOCUS_RING =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]';

/** The focus ring drawn inside the control, for cells whose container clips outside it. */
export const FOCUS_RING_INSET =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-primary)]';

/**
 * The focus ring drawn unconditionally, for Focus kept in state rather than in
 * DOM focus. Callers decide when it shows (after key input, ADR 0001).
 */
export const FOCUS_RING_SHOWN = 'outline-solid outline-2 outline-offset-2 outline-[var(--theme-primary)]';

/**
 * Disabled looks inactive whatever the variant: no fill, a dashed outline and
 * muted text. `aria-disabled` gets the same look for buttons that stay
 * focusable so a Tooltip can explain why (they keep hover but do nothing).
 */
const DISABLED =
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-dashed disabled:border-[var(--theme-outline)] disabled:bg-transparent disabled:text-[var(--theme-text-muted)] ' +
  'aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:border-[var(--theme-outline)] aria-disabled:bg-transparent aria-disabled:text-[var(--theme-text-muted)] aria-disabled:filter-none';

const BASE =
  `inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--theme-radius-lg)] border font-bold transition-colors ${FOCUS_RING} active:brightness-90 ${DISABLED}`;

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-[var(--theme-background)] hover:bg-[var(--theme-primary-container)] hover:text-[var(--theme-text)]',
  secondary:
    'border-[var(--theme-outline)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:bg-[var(--theme-primary-container)]',
  icon:
    'border-transparent bg-transparent text-[var(--theme-text-muted)] hover:bg-[var(--theme-primary-container)] hover:text-[var(--theme-text)]',
  // Selected is a solid fill; hovering an unselected toggle only outlines it,
  // so the selected one always stands out.
  toggle:
    'border-transparent bg-transparent text-[var(--theme-text-muted)] aria-[pressed=false]:hover:border-[var(--theme-outline)] aria-[pressed=false]:hover:text-[var(--theme-text)] aria-pressed:border-[var(--theme-primary)] aria-pressed:bg-[var(--theme-primary)] aria-pressed:text-[var(--theme-background)]',
  // A solid fill, so it still reads as a button when disabled (an outline at
  // half opacity looked like a label).
  destructive:
    'border-[var(--theme-tertiary)] bg-[var(--theme-tertiary)] text-[var(--theme-background)] hover:brightness-110',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Toggle variant only: whether the toggle is on. Exposed as `aria-pressed`. */
  pressed?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  pressed,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const shape = variant === 'icon' ? SQUARE[size] : PADDING[size];
  return (
    <button
      type={type}
      aria-pressed={variant === 'toggle' ? Boolean(pressed) : undefined}
      className={`${BASE} ${HEIGHT[size]} ${shape} ${VARIANT[variant]} ${className}`}
      {...rest}
    />
  );
}
