"use client";

import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';

/** Hover delay before a tooltip shows; keyboard focus shows it at once. */
export const TOOLTIP_DELAY_MS = 120;

interface TooltipProps {
  /** Empty shows no tooltip, so a control can keep its wrapper (and Focus) while it has nothing to explain. */
  content: string;
  /** The control the tooltip describes. It receives `aria-describedby`. */
  children: ReactElement<{ 'aria-describedby'?: string }>;
}

const GAP = 8;

/**
 * A fast tooltip shown on hover and on keyboard focus. It renders in a portal
 * so ancestors with blur or transforms can't trap it.
 */
export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isOpen = Boolean(content) && (isHovered || isFocused);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHovered(false);
        setIsFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const tipElement = tipRef.current;
    const anchor = anchorRef.current?.getBoundingClientRect();
    const tip = tipElement?.getBoundingClientRect();
    if (!tipElement || !anchor || !tip) return;
    const below = anchor.bottom + GAP;
    const top = below + tip.height > window.innerHeight ? anchor.top - GAP - tip.height : below;
    const centred = anchor.left + anchor.width / 2 - tip.width / 2;
    const left = Math.min(Math.max(GAP, centred), window.innerWidth - tip.width - GAP);
    tipElement.style.top = `${top}px`;
    tipElement.style.left = `${left}px`;
    tipElement.style.visibility = 'visible';
  }, [isOpen, content]);

  const show = () => {
    clearTimer();
    timerRef.current = window.setTimeout(() => setIsHovered(true), TOOLTIP_DELAY_MS);
  };

  const hide = () => {
    clearTimer();
    setIsHovered(false);
  };

  const onFocus = (event: FocusEvent<HTMLSpanElement>) => {
    if (isKeyboardFocus(event.target)) setIsFocused(true);
  };

  return (
    <span
      ref={anchorRef}
      className="inline-flex"
      onPointerEnter={show}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={onFocus}
      onBlur={() => setIsFocused(false)}
    >
      {cloneElement(children, { 'aria-describedby': content ? id : undefined })}
      <span id={id} hidden>
        {content}
      </span>
      {isOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={tipRef}
              role="tooltip"
              className="pointer-events-none fixed z-[10000] max-w-xs rounded-[var(--theme-radius-md)] border border-[var(--theme-outline)] bg-[var(--theme-surface)] px-2.5 py-1.5 text-xs font-bold normal-case tracking-normal text-[var(--theme-text)] shadow-lg"
              style={{ top: 0, left: 0, visibility: 'hidden' }}
            >
              {content}
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}

function isKeyboardFocus(element: EventTarget) {
  try {
    return (element as Element).matches(':focus-visible');
  } catch {
    return true;
  }
}
